import "dotenv/config";
import { connectDB } from "./config/db.js";
import { Crop } from "./modules/crop/model.js";
import { Batch } from "./modules/batch/model.js";
import { Order } from "./modules/order/model.js";
import { Payment } from "./modules/payment/model.js";
import { User } from "./modules/user/model.js";

const CROPS_SEED = [
  {
    name: "Himsagar Mango",
    category: "Fruit",
    season: "May to June",
    image: "https://images.unsplash.com/photo-1553279768-865429fa0078?w=800&q=80",
    description: "Fiberless, sweet Rajshahi & Chapainawabganj orchard mangoes picked at peak maturity.",
    isActive: true,
  },
  {
    name: "China-3 Lychee",
    category: "Fruit",
    season: "May to June",
    image: "https://images.unsplash.com/photo-1591206369811-4eeb2f03bc95?w=800&q=80",
    description: "Juicy, small-seeded Dinajpur lychees harvested early morning and packed in ventilated crates.",
    isActive: true,
  },
  {
    name: "Chinigura Aromatic Rice",
    category: "Rice & Grain",
    season: "November to February",
    image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800&q=80",
    description: "Sun-dried Dinajpur aromatic short-grain rice milled fresh for polao and payesh.",
    isActive: true,
  },
  {
    name: "Sundarbans Raw Honey",
    category: "Honey & Dairy",
    season: "April to June",
    image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=800&q=80",
    description: "Unheated Khalisha flower honey collected by licensed Satkhira mouali cooperatives.",
    isActive: true,
  },
  {
    name: "Padma Hilsa",
    category: "Fish",
    season: "August to October",
    image: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&q=80",
    description: "Fresh river-caught Chandpur silver hilsa packed in insulated ice boxes straight from the ghat.",
    isActive: true,
  },
  {
    name: "Bogura Red Potato",
    category: "Vegetable",
    season: "January to March",
    image: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=800&q=80",
    description: "Firm, nutty-flavored red-skin potatoes grown in sandy Bogura loam.",
    isActive: true,
  },
  {
    name: "Sylhet Shatkora",
    category: "Fruit",
    season: "July to September",
    image: "https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=800&q=80",
    description: "Fragrant wild citrus from Sylhet hill orchards, prized for traditional curries.",
    isActive: true,
  },
  {
    name: "Pabna Ghee",
    category: "Honey & Dairy",
    season: "Year-round",
    image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=800&q=80",
    description: "Slow-simmered cultured cow ghee made by Sirajganj-Pabna dairy cooperative families.",
    isActive: true,
  },
  {
    name: "Khulna Chui Jhal",
    category: "Spice",
    season: "Year-round",
    image: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=800&q=80",
    description: "Fresh aromatic Piper chaba stems harvested from Dumuria & Bagerhat homesteads.",
    isActive: true,
  },
];

function futureDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function pastDays(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

async function seed() {
  await connectDB();
  console.log("Seeding KrishiHaat database...");

  // 1. Ensure demo operator profiles exist in user collection (metadata only; register via BetterAuth for login or use seeded docs)
  const demoOperators = [
    {
      name: "Abdul Karim",
      email: "barind.operator@krishihaat.test",
      role: "operator",
      phone: "01711000001",
      district: "Rajshahi",
      address: "Bagha Orchard Road, Rajshahi",
      farmName: "Barind Mango Growers",
      isVerified: true,
    },
    {
      name: "Mizanur Rahman",
      email: "dinajpur.operator@krishihaat.test",
      role: "operator",
      phone: "01711000002",
      district: "Dinajpur",
      address: "Birol Agro Cooperative, Dinajpur",
      farmName: "Dinajpur Agro Collective",
      isVerified: true,
    },
  ];

  for (const op of demoOperators) {
    await User.updateOne(
      { email: op.email },
      { $setOnInsert: { ...op, createdAt: new Date() } },
      { upsert: true }
    );
  }

  // 2. Seed Crops
  const cropMap = {};
  for (const crop of CROPS_SEED) {
    const doc = await Crop.findOneAndUpdate(
      { name: crop.name },
      { $setOnInsert: crop },
      { upsert: true, new: true }
    );
    cropMap[crop.name] = doc;
  }

  // 3. Seed Batches (only if fewer than 10 exist)
  const existingBatchCount = await Batch.countDocuments();
  if (existingBatchCount < 10) {
    const batchesData = [
      {
        cropName: "Himsagar Mango",
        title: "Rajshahi Bagha Himsagar — Early Orchard Pick",
        description: "Tree-ripened carbide-free Himsagar mangoes sorted by hand and packed in 10 kg breathable cartons.",
        district: "Rajshahi",
        harvestDate: futureDays(14),
        totalKg: 1200,
        availableKg: 860,
        pricePerKg: 125,
        minOrderKg: 5,
        deliveryCharge: 120,
        status: "open",
        operator: demoOperators[0],
      },
      {
        cropName: "Himsagar Mango",
        title: "Chapainawabganj Shibganj Premium Himsagar",
        description: "Single-orchard mature Himsagar harvest from Shibganj, shipped overnight to Dhaka and Chattogram.",
        district: "Chapainawabganj",
        harvestDate: futureDays(20),
        totalKg: 800,
        availableKg: 540,
        pricePerKg: 135,
        minOrderKg: 5,
        deliveryCharge: 130,
        status: "open",
        operator: demoOperators[0],
      },
      {
        cropName: "China-3 Lychee",
        title: "Dinajpur Birol China-3 Fresh Lychee",
        description: "Plump, small-seed China-3 lychees picked at dawn with leafy stems to preserve moisture.",
        district: "Dinajpur",
        harvestDate: futureDays(10),
        totalKg: 600,
        availableKg: 290,
        pricePerKg: 260,
        minOrderKg: 3,
        deliveryCharge: 150,
        status: "open",
        operator: demoOperators[1],
      },
      {
        cropName: "Chinigura Aromatic Rice",
        title: "Dinajpur New-Season Chinigura Polao Rice",
        description: "Unpolished, naturally fragrant Chinigura rice milled 48 hours before dispatch.",
        district: "Dinajpur",
        harvestDate: futureDays(18),
        totalKg: 2000,
        availableKg: 1450,
        pricePerKg: 145,
        minOrderKg: 5,
        deliveryCharge: 100,
        status: "open",
        operator: demoOperators[1],
      },
      {
        cropName: "Sundarbans Raw Honey",
        title: "Satkhira Khalisha Raw Sundarbans Honey",
        description: "Pure raw forest honey filtered only through muslin cloth, bottled in food-grade glass jars.",
        district: "Satkhira",
        harvestDate: futureDays(12),
        totalKg: 300,
        availableKg: 185,
        pricePerKg: 950,
        minOrderKg: 1,
        deliveryCharge: 110,
        status: "open",
        operator: demoOperators[0],
      },
      {
        cropName: "Bogura Red Potato",
        title: "Bogura Shibganj Fresh Red Potato Harvest",
        description: "Dry-cured red potatoes direct from Bogura fields, ideal for curries and roasting.",
        district: "Bogura",
        harvestDate: futureDays(16),
        totalKg: 2500,
        availableKg: 1900,
        pricePerKg: 48,
        minOrderKg: 10,
        deliveryCharge: 100,
        status: "open",
        operator: demoOperators[1],
      },
      {
        cropName: "Khulna Chui Jhal",
        title: "Dumuria Fresh Mature Chui Jhal Stems",
        description: "Thick aromatic chui jhal stems harvested to order and wrapped in moist banana leaf.",
        district: "Khulna",
        harvestDate: futureDays(9),
        totalKg: 250,
        availableKg: 170,
        pricePerKg: 680,
        minOrderKg: 1,
        deliveryCharge: 110,
        status: "open",
        operator: demoOperators[0],
      },
      {
        cropName: "Sylhet Shatkora",
        title: "Jaintiapur Hill Orchard Fresh Shatkora",
        description: "Thick-rind aromatic Shatkora citrus harvested from Jaintiapur smallholder gardens.",
        district: "Sylhet",
        harvestDate: futureDays(22),
        totalKg: 400,
        availableKg: 320,
        pricePerKg: 220,
        minOrderKg: 2,
        deliveryCharge: 120,
        status: "open",
        operator: demoOperators[1],
      },
      {
        cropName: "Pabna Ghee",
        title: "Bera Cooperative Pure Cultured Cow Ghee",
        description: "Small-batch granular ghee churned from grass-fed Pabna dairy milk.",
        district: "Pabna",
        harvestDate: futureDays(15),
        totalKg: 150,
        availableKg: 0, // Sold out example
        pricePerKg: 1450,
        minOrderKg: 1,
        deliveryCharge: 100,
        status: "open",
        operator: demoOperators[0],
      },
      {
        cropName: "Padma Hilsa",
        title: "Chandpur Ghat Fresh River Hilsa (900g+)",
        description: "Direct-from-boat Padma Hilsa chilled immediately in food-grade crushed ice.",
        district: "Chandpur",
        harvestDate: pastDays(2),
        totalKg: 400,
        availableKg: 80,
        pricePerKg: 1650,
        minOrderKg: 2,
        deliveryCharge: 180,
        status: "dispatched",
        operator: demoOperators[1],
      },
      {
        cropName: "Himsagar Mango",
        title: "Rajshahi First-Flush Mango Batch (Completed)",
        description: "Completed early season mango batch delivered across Dhaka metro.",
        district: "Rajshahi",
        harvestDate: pastDays(10),
        totalKg: 500,
        availableKg: 0,
        pricePerKg: 120,
        minOrderKg: 5,
        deliveryCharge: 120,
        status: "delivered",
        operator: demoOperators[0],
      },
    ];

    const createdBatches = [];
    for (const item of batchesData) {
      const crop = cropMap[item.cropName];
      const batch = await Batch.create({
        cropId: crop._id,
        cropName: crop.name,
        category: crop.category,
        title: item.title,
        description: item.description,
        image: crop.image,
        district: item.district,
        harvestDate: item.harvestDate,
        totalKg: item.totalKg,
        availableKg: item.availableKg,
        pricePerKg: item.pricePerKg,
        minOrderKg: item.minOrderKg,
        deliveryCharge: item.deliveryCharge,
        status: item.status,
        operatorName: item.operator.name,
        operatorEmail: item.operator.email,
        farmName: item.operator.farmName,
      });
      createdBatches.push(batch);
    }

    // 4. Seed a few paid orders & payments for realistic analytics
    const sampleOrders = [
      { batch: createdBatches[0], qty: 10, buyerEmail: "buyer@krishihaat.test", buyerName: "Tasnim Ahmed", status: "confirmed" },
      { batch: createdBatches[2], qty: 6, buyerEmail: "buyer@krishihaat.test", buyerName: "Tasnim Ahmed", status: "confirmed" },
      { batch: createdBatches[9], qty: 4, buyerEmail: "buyer@krishihaat.test", buyerName: "Tasnim Ahmed", status: "dispatched" },
      { batch: createdBatches[10], qty: 15, buyerEmail: "buyer@krishihaat.test", buyerName: "Tasnim Ahmed", status: "delivered" },
    ];

    for (let i = 0; i < sampleOrders.length; i++) {
      const s = sampleOrders[i];
      const totalAmount = s.qty * s.batch.pricePerKg + s.batch.deliveryCharge;
      const tranId = `KH_SEED_${Date.now()}_${i + 1}`;
      const order = await Order.create({
        batchId: s.batch._id,
        batchTitle: s.batch.title,
        cropName: s.batch.cropName,
        image: s.batch.image,
        harvestDate: s.batch.harvestDate,
        operatorEmail: s.batch.operatorEmail,
        farmName: s.batch.farmName,
        buyerName: s.buyerName,
        buyerEmail: s.buyerEmail,
        buyerPhone: "01712345678",
        deliveryAddress: "House 14, Road 7, Dhanmondi",
        deliveryDistrict: "Dhaka",
        quantityKg: s.qty,
        pricePerKg: s.batch.pricePerKg,
        deliveryCharge: s.batch.deliveryCharge,
        totalAmount,
        status: s.status,
        paymentStatus: "paid",
        tranId,
      });

      await Payment.create({
        orderId: order._id,
        batchId: s.batch._id,
        tranId,
        valId: `VAL_SEED_${i + 1}`,
        amount: totalAmount,
        currency: "BDT",
        status: "VALID",
        cardType: i % 2 === 0 ? "BKASH-BKash" : "VISA-Dutch Bangla",
        buyerEmail: s.buyerEmail,
        operatorEmail: s.batch.operatorEmail,
        cropName: s.batch.cropName,
      });
    }
  }

  console.log("KrishiHaat seed complete.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
