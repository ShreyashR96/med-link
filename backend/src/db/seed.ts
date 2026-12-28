import bcrypt from 'bcryptjs';
import { query, transaction, initPostgres } from './postgres';
import { MOCK_MEDICINES, MOCK_DISTRIBUTORS } from '../mockData';

export async function seedDatabase(force = false): Promise<void> {
  const existingUsers = await query('SELECT count(*) FROM users;');
  const existingMeds = await query('SELECT count(*) FROM medicines;');
  const existingDist = await query('SELECT count(*) FROM distributors;');

  // If already seeded with 100 medicines and 5 Kolhapur distributors, skip unless force = true
  if (!force && parseInt(existingUsers.rows[0].count, 10) > 0 && parseInt(existingMeds.rows[0].count, 10) >= 100 && parseInt(existingDist.rows[0].count, 10) >= 5) {
    console.log('ℹ️ Database already seeded with 100 medicines and Kolhapur distributors. Skipping.');
    return;
  }

  console.log(`🌱 Seeding MedLink AI database (Force: ${force}, 100 Medicines, 5 Kolhapur Distributors)...`);

  await transaction(async (tx) => {
    if (force) {
      console.log('🧹 Clearing legacy inventory, orders, batches and medicine records...');
      await tx.query(`DELETE FROM supplier_order_items;`);
      await tx.query(`DELETE FROM supplier_orders;`);
      await tx.query(`DELETE FROM stock_movements;`);
      await tx.query(`DELETE FROM batches;`);
      await tx.query(`DELETE FROM distributor_inventories;`);
      await tx.query(`DELETE FROM store_inventories;`);
      await tx.query(`DELETE FROM medicine_identifiers;`);
      await tx.query(`DELETE FROM medicines;`);
      await tx.query(`DELETE FROM distributors;`);
    }

    // 1. SYSTEM SETTINGS
    await tx.query(
      `INSERT INTO system_settings (key, value) VALUES ($1, $2)
       ON CONFLICT (key) DO UPDATE SET value = $2;`,
      [
        'recommendation_weights',
        JSON.stringify({
          stockWeight: 0.40,
          priceWeight: 0.25,
          slaWeight: 0.20,
          speedWeight: 0.15,
        }),
      ]
    );

    // 2. USERS
    const passwordHash = await bcrypt.hash('Password@123', 10);
    const adminHash = await bcrypt.hash('Admin@123', 10);

    // Admin User
    await tx.query(
      `INSERT INTO users (id, email, password_hash, role, status)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET email = $2, role = $4;`,
      ['usr-admin-01', 'admin@medlink.io', adminHash, 'ADMIN', 'APPROVED']
    );

    // Medical Store User (Apollo Care Pharmacy)
    await tx.query(
      `INSERT INTO users (id, email, password_hash, role, status)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET email = $2;`,
      ['usr-store-01', 'apollo.chemist@medlink.io', passwordHash, 'MEDICAL_STORE', 'APPROVED']
    );

    // Medical Store Record
    await tx.query(
      `INSERT INTO medical_stores (id, user_id, store_name, license_number, gstin, phone, address, city, state, pincode, verification_status, verified_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
       ON CONFLICT (id) DO UPDATE SET store_name = $3, license_number = $4, phone = $6, address = $7, city = $8, pincode = $10;`,
      [
        'store-apollo-01',
        'usr-store-01',
        'Apollo Care Pharmacy',
        'DL-2024-MH-APO8821',
        '27AABCA1234F1Z8',
        '+91 98200 11223',
        'Shop 4, Colaba Causeway, Fort',
        'Mumbai',
        'Maharashtra',
        '400001',
        'APPROVED',
      ]
    );

    // 3. SEED 5 KOLHAPUR DISTRIBUTORS
    for (let i = 0; i < MOCK_DISTRIBUTORS.length; i++) {
      const d = MOCK_DISTRIBUTORS[i];
      const distUserId = `usr-dist-${i + 1}`;
      const email = `distributor.${d.id.replace('dist-', '')}@medlink.io`;

      await tx.query(
        `INSERT INTO users (id, email, password_hash, role, status)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE SET email = $2;`,
        [distUserId, email, passwordHash, 'DISTRIBUTOR', 'APPROVED']
      );

      await tx.query(
        `INSERT INTO distributors (id, user_id, company_name, license_number, gstin, phone, address, city, state, pincode, coverage_pincodes, fulfillment_rating, on_time_delivery_rate, avg_lead_time_hours, verification_status, verified_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW())
         ON CONFLICT (id) DO UPDATE SET
           company_name = $3,
           license_number = $4,
           phone = $6,
           address = $7,
           city = $8,
           pincode = $10,
           coverage_pincodes = $11,
           fulfillment_rating = $12,
           on_time_delivery_rate = $13,
           avg_lead_time_hours = $14,
           verification_status = $15;`,
        [
          d.id,
          distUserId,
          d.companyName,
          d.licenseNumber,
          `27AABC${d.id.replace('-', '').toUpperCase()}1Z${i + 1}`,
          d.phone,
          d.address,
          d.city,
          'Maharashtra',
          d.pincode,
          d.coveragePincodes,
          d.fulfillmentRating,
          d.onTimeDeliveryRate,
          d.avgLeadTimeHours,
          d.status,
        ]
      );
    }

    // 4. SEED 100 MEDICINES MASTER CATALOGUE
    for (const m of MOCK_MEDICINES) {
      const gstRate = m.category.includes('Nutritional') ? 18.0 : m.category.includes('Inhaler') ? 5.0 : 12.0;
      await tx.query(
        `INSERT INTO medicines (id, brand_name, generic_name, composition, dosage_form, strength, release_characteristics, pack_size, manufacturer, category, rx_type, storage_condition, hsn_code, gst_rate, base_price, atc_code, verification_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
         ON CONFLICT (id) DO UPDATE SET
           brand_name = $2,
           generic_name = $3,
           composition = $4,
           dosage_form = $5,
           strength = $6,
           pack_size = $8,
           manufacturer = $9,
           category = $10,
           base_price = $15;`,
        [
          m.id,
          m.brandName,
          m.genericName,
          m.composition,
          m.dosageForm,
          m.strength,
          'IMMEDIATE_RELEASE',
          m.packSize,
          m.manufacturer,
          m.category,
          m.rxType,
          m.storageCondition === 'COLD_CHAIN' ? 'REFRIGERATED_2_8C' : (m.storageCondition || 'ROOM_TEMPERATURE'),
          '300490',
          gstRate,
          m.basePrice,
          m.atcCode,
          'VERIFIED',
        ]
      );

      // Product Identifiers (EAN-13 Barcode)
      await tx.query(
        `INSERT INTO medicine_identifiers (id, medicine_id, code_type, code_value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING;`,
        [`ident-${m.id}`, m.id, 'BARCODE_EAN13', `890${m.id.replace('med-', '').padStart(10, '0')}`]
      );
    }

    // 5. SEED REALISTIC INVENTORIES & BATCHES ACROSS 5 KOLHAPUR DISTRIBUTORS
    // Distribute medicines so each distributor has a unique catalog footprint:
    // dist-01 (J.P.Traders): indices 0-45, 75-88 (Antibiotics, Analgesics, Cardiac, Vitamins)
    // dist-02 (ARIHANT DISTRIBUTORS): indices 0-20, 40-65 (Antibiotics, Diabetes, GI)
    // dist-03 (SHRI SALES): indices 15-30, 60-78, 85-95 (Analgesics, Respiratory, Topicals)
    // dist-04 (NEW DEAL MEDILINKS): indices 25-55, 65-88 (Cardiac, Diabetes, Respiratory, Nutrition)
    // dist-05 (NEW DEAL DAVA BAZAR): indices 15-28, 55-66, 85-100 (Analgesics, GI, Topicals, Eye/ENT)
    const distConfigs = [
      {
        id: 'dist-01',
        prefix: 'JPT',
        filter: (idx: number) => (idx >= 0 && idx <= 45) || (idx >= 75 && idx <= 88),
      },
      {
        id: 'dist-02',
        prefix: 'ARI',
        filter: (idx: number) => (idx >= 0 && idx <= 20) || (idx >= 40 && idx <= 65),
      },
      {
        id: 'dist-03',
        prefix: 'SSP',
        filter: (idx: number) => (idx >= 15 && idx <= 30) || (idx >= 60 && idx <= 78) || (idx >= 85 && idx <= 95),
      },
      {
        id: 'dist-04',
        prefix: 'NDM',
        filter: (idx: number) => (idx >= 25 && idx <= 55) || (idx >= 65 && idx <= 88),
      },
      {
        id: 'dist-05',
        prefix: 'NDB',
        filter: (idx: number) => (idx >= 15 && idx <= 28) || (idx >= 55 && idx <= 66) || (idx >= 85 && idx < 100),
      },
    ];

    for (const dCfg of distConfigs) {
      for (let idx = 0; idx < MOCK_MEDICINES.length; idx++) {
        if (!dCfg.filter(idx)) continue;

        const med = MOCK_MEDICINES[idx];
        const invId = `inv-${dCfg.prefix.toLowerCase()}-${med.id}`;
        const batchId = `bth-${dCfg.prefix.toLowerCase()}-${med.id}`;
        const onHand = 90 + ((idx * 7) % 180);
        const reserved = idx % 4 === 0 ? 15 : 0;
        const available = onHand - reserved;
        const unitCost = parseFloat((med.basePrice * 0.78).toFixed(2));
        const sellingPrice = parseFloat((med.basePrice * (1 + (idx % 3) * 0.02)).toFixed(2));
        const mrp = parseFloat((med.basePrice * 1.25).toFixed(2));

        // 1 batch under quarantine for QA test demonstration in dist-01
        const isQuarantined = dCfg.id === 'dist-01' && idx === 3; // Cifran 500 batch in JPT quarantined

        await tx.query(
          `INSERT INTO distributor_inventories (id, distributor_id, medicine_id, on_hand_quantity, reserved_quantity, available_quantity, unit_cost, selling_price, mrp, min_threshold, is_low_stock)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT (id) DO UPDATE SET
             on_hand_quantity = $4,
             available_quantity = $6,
             selling_price = $8;`,
          [
            invId,
            dCfg.id,
            med.id,
            onHand,
            reserved,
            isQuarantined ? 0 : available,
            unitCost,
            sellingPrice,
            mrp,
            30,
            available <= 30,
          ]
        );

        await tx.query(
          `INSERT INTO batches (id, inventory_id, distributor_id, medicine_id, batch_number, manufacturing_date, expiry_date, on_hand_quantity, reserved_quantity, available_quantity, mrp, unit_cost, selling_price, qa_quarantine_status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
           ON CONFLICT (id) DO UPDATE SET
             on_hand_quantity = $8,
             available_quantity = $10,
             qa_quarantine_status = $14;`,
          [
            batchId,
            invId,
            dCfg.id,
            med.id,
            `BTH-${dCfg.prefix}-${1000 + idx}`,
            '2025-01-15',
            new Date(Date.now() + (200 + ((idx * 13) % 400)) * 86400000).toISOString().split('T')[0],
            onHand,
            reserved,
            isQuarantined ? 0 : available,
            mrp,
            unitCost,
            sellingPrice,
            isQuarantined ? 'QUARANTINED' : 'RELEASED',
          ]
        );
      }
    }
  });

  console.log('✅ PostgreSQL seeded with 5 Kolhapur distributors and 100 authentic medicines catalogue.');
  await seedRetailPOSData(force);
}

/**
 * Seed Retail Pharmacy POS, Store Inventory, and Customers for Apollo Care Pharmacy
 */
export async function seedRetailPOSData(force = false): Promise<void> {
  const storeId = 'store-apollo-01';

  const existingInv = await query(`SELECT count(*) FROM store_inventories WHERE medical_store_id = $1;`, [storeId]);
  if (!force && parseInt(existingInv.rows[0].count, 10) >= 35) {
    return;
  }

  console.log('🌱 Seeding Retail Store POS Inventory & Customers for Apollo Care Pharmacy...');

  await transaction(async (tx) => {
    // 1. Seed Customers
    const sampleCustomers = [
      { id: 'cust-01', name: 'Rajesh Sharma', phone: '9820112345', doctor: 'Dr. V. Mehta (Cardiologist)', address: 'Flat 12, Fort, Mumbai' },
      { id: 'cust-02', name: 'Priya Kulkarni', phone: '9820223456', doctor: 'Dr. S. Kulkarni (General Physician)', address: 'B-4, Colaba, Mumbai' },
      { id: 'cust-03', name: 'Amit Verma', phone: '9820334567', doctor: 'Dr. R. Singhania (Pulmonologist)', address: 'Marine Lines, Mumbai' },
      { id: 'cust-04', name: 'Sunita Patil', phone: '9820445678', doctor: 'Dr. N. Joshi (Diabetologist)', address: 'Churchgate, Mumbai' },
      { id: 'cust-05', name: 'Farhan Merchant', phone: '9820556789', doctor: 'Dr. K. Patel (Pediatrician)', address: 'Nariman Point, Mumbai' },
      { id: 'cust-06', name: 'Dr. Ramesh Kadam', phone: '9823011445', doctor: 'Self-Physician', address: 'Tarabai Park, Kolhapur' },
    ];

    for (const c of sampleCustomers) {
      await tx.query(
        `INSERT INTO customers (id, medical_store_id, name, phone, doctor_name, address)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET name = $3, phone = $4, doctor_name = $5, address = $6;`,
        [c.id, storeId, c.name, c.phone, c.doctor, c.address]
      );
    }

    // 2. Seed Retail Store Inventory with 50 popular medicines
    const medsRes = await tx.query(`SELECT * FROM medicines ORDER BY id ASC LIMIT 50;`);
    for (let i = 0; i < medsRes.rows.length; i++) {
      const m = medsRes.rows[i];
      const base = parseFloat(m.base_price);
      let onHand = 35 + ((i * 5) % 45);
      let minThreshold = 20;
      let expDate = '2028-12-31';

      // Specific authentic operational conditions
      if (m.brand_name.toLowerCase().includes('amlong')) {
        onHand = 14; // User prompt explicitly: "means there are 14 medcines and I have added 12 in the bill"
        minThreshold = 15;
      } else if (m.brand_name.toLowerCase().includes('asthalin')) {
        onHand = 6; // Low stock alert
        minThreshold = 20;
      } else if (m.brand_name.toLowerCase().includes('zifi')) {
        onHand = 0; // Out of stock
      } else if (m.brand_name.toLowerCase().includes('glycomet')) {
        expDate = new Date(Date.now() + 22 * 86400000).toISOString().split('T')[0]; // Urgent expiry in 22 days
      } else if (m.brand_name.toLowerCase().includes('dolo')) {
        onHand = 85;
      }

      const mrp = Math.round(base * 1.25);
      const unitCost = Math.round(base * 0.82);
      const sellingPrice = Math.round(base * 1.15);

      await tx.query(
        `INSERT INTO store_inventories (id, medical_store_id, medicine_id, batch_number, expiry_date, on_hand_quantity, unit_cost, mrp, selling_price, min_threshold)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (medical_store_id, medicine_id, batch_number)
         DO UPDATE SET on_hand_quantity = $6, mrp = $8, selling_price = $9, expiry_date = $5;`,
        [
          `st-inv-${m.id}`,
          storeId,
          m.id,
          `BTH-APO-${8800 + i}`,
          expDate,
          onHand,
          unitCost,
          mrp,
          sellingPrice,
          minThreshold,
        ]
      );
    }
  });

  console.log('✅ Retail POS seeded with 50 store inventory medicines, customers, and active shelf batches.');
}

// Standalone execution helper
if (require.main === module) {
  initPostgres()
    .then(() => seedDatabase(true))
    .then(() => {
      console.log('Seeding script finished.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seeding error:', err);
      process.exit(1);
    });
}
