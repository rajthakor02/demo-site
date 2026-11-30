import { getDb, getClient } from "../src/lib/db";
import { validateAndImport } from "../src/lib/catalog";
import { ObjectId } from "mongodb";

// Load the same local environment file that Next.js uses when the seed runs via tsx.
import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

const categories = [
  ["Head Protection","head-protection","Helmets and head protection for site work."],
  ["Fall Arrest Harnesses","fall-arrest-harnesses","Full body harnesses and equipment for work at height."],
  ["Lanyards","lanyards","Fall restraint and energy absorbing lanyards."],
  ["Anchor Points","anchor-points","Anchorage equipment and connectors."],
  ["Safety Netting","safety-netting","Collective fall protection netting."],
  ["Hi-Vis Clothing","hi-vis-clothing","High visibility garments and apparel."],
  ["Gloves","gloves","Hand protection for construction and industry."],
  ["Eye Protection","eye-protection","Protective eyewear and goggles."],
  ["Site Signage","site-signage","Safety signs and site communications."]
].map(([name,slug,description])=>({ _id:slug, name, slug, description }));
const products = [
 {sku:"NS-HH-100",name:"Vantage Site Helmet",slug:"vantage-site-helmet",description:"Lightweight vented helmet with a six-point harness and adjustable fit for everyday construction and maintenance work.",categoryId:"head-protection",categoryName:"Head Protection",price:42.5,currency:"USD",stock:34,status:"active",certifications:["EN 397"],requiresCertification:true,specifications:{Shell:"HDPE",Adjustment:"Ratchet",Color:"White"}},
 {sku:"NS-FH-210",name:"Summit Full-Body Harness",slug:"summit-full-body-harness",description:"Padded full-body harness with dorsal and sternal attachment points for positioning and fall arrest systems.",categoryId:"fall-arrest-harnesses",categoryName:"Fall Arrest Harnesses",price:189,currency:"USD",stock:12,status:"active",certifications:["EN 361","ANSI Z359.11"],requiresCertification:true,specifications:{Sizes:"S–XL",Attachment:"Dorsal and sternal",Material:"Polyester webbing"}},
 {sku:"NS-LN-115",name:"Energy Absorbing Twin Lanyard",slug:"energy-absorbing-twin-lanyard",description:"Twin-leg fall arrest lanyard with integrated energy absorber and scaffold hooks for continuous connection.",categoryId:"lanyards",categoryName:"Lanyards",price:126,currency:"USD",stock:18,status:"active",certifications:["EN 355","ANSI Z359.13"],requiresCertification:true,specifications:{Length:"1.8 m",Legs:"Twin",Connectors:"Steel scaffold hooks"}},
 {sku:"NS-AN-300",name:"BeamGrip Adjustable Anchor",slug:"beamgrip-adjustable-anchor",description:"Portable adjustable beam anchor for temporary attachment on suitable structural steel. Verify substrate and compatibility.",categoryId:"anchor-points",categoryName:"Anchor Points",price:244.5,currency:"USD",stock:7,status:"active",certifications:["EN 795 Type B"],requiresCertification:true,specifications:{Range:"75–250 mm",Material:"Galvanized steel",Use:"Temporary anchor"}},
 {sku:"NS-SN-018",name:"Perimeter Safety Net Panel",slug:"perimeter-safety-net-panel",description:"Knotted debris and personnel safety net panel for temporary perimeter protection and construction applications.",categoryId:"safety-netting",categoryName:"Safety Netting",price:79,currency:"USD",stock:0,status:"active",certifications:["EN 1263-1"],requiresCertification:true,specifications:{Size:"5 × 10 m",Mesh:"100 mm",Material:"Polypropylene"}},
 {sku:"NS-HV-042",name:"High-Visibility Site Jacket",slug:"high-visibility-site-jacket",description:"Water-resistant hi-vis jacket with reflective bands, practical storage and a comfortable fit for outdoor site teams.",categoryId:"hi-vis-clothing",categoryName:"Hi-Vis Clothing",price:68.5,currency:"USD",stock:45,status:"active",certifications:["EN ISO 20471 Class 3"],requiresCertification:true,specifications:{Color:"Fluorescent yellow",Class:"3",Sizes:"S–3XL"}},
 {sku:"NS-GL-065",name:"Impact-Resistant Work Gloves",slug:"impact-resistant-work-gloves",description:"Durable work gloves with reinforced palm, impact protection and grip coating for material handling.",categoryId:"gloves",categoryName:"Gloves",price:24,currency:"USD",stock:61,status:"active",certifications:["EN 388: 4X43DP"],requiresCertification:true,specifications:{Coating:"Nitrile",Sizes:"7–11",CutLevel:"A"}},
 {sku:"NS-EY-031",name:"ClearView Safety Glasses",slug:"clearview-safety-glasses",description:"Lightweight wraparound safety glasses with clear lenses and side protection for general site use.",categoryId:"eye-protection",categoryName:"Eye Protection",price:13.75,currency:"USD",stock:88,status:"active",certifications:["EN 166","ANSI Z87.1+"],requiresCertification:true,specifications:{Lens:"Clear polycarbonate",Fit:"Wraparound",Coating:"Anti-scratch"}},
 {sku:"NS-SG-009",name:"Mandatory PPE Site Sign",slug:"mandatory-ppe-site-sign",description:"Weather-resistant sign reminding visitors and contractors to wear required personal protective equipment.",categoryId:"site-signage",categoryName:"Site Signage",price:9.5,currency:"USD",stock:50,status:"active",certifications:[],requiresCertification:false,specifications:{Size:"300 × 400 mm",Material:"Rigid PVC",Mounting:"Pre-drilled"}},
 {sku:"NS-FH-099",name:"Legacy Positioning Harness",slug:"legacy-positioning-harness",description:"Discontinued placeholder product retained to demonstrate legacy catalog handling; not available to purchase.",categoryId:"fall-arrest-harnesses",categoryName:"Fall Arrest Harnesses",price:99,currency:"USD",stock:0,status:"discontinued",certifications:[],requiresCertification:true,specifications:{Status:"Discontinued"}}
];
async function main(){
 const db=await getDb();
 await Promise.all([
  db.collection("products").createIndex({sku:1},{unique:true}),db.collection("products").createIndex({slug:1},{unique:true}),db.collection("products").createIndex({name:"text",sku:"text",description:"text"}),db.collection("carts").createIndex({updatedAt:1},{expireAfterSeconds:60*60*24*14}),db.collection("orders").createIndex({orderNumber:1},{unique:true}),
 ]);
 await db.collection("categories").bulkWrite(categories.map(c=>({updateOne:{filter:{slug:c.slug},update:{$set:c},upsert:true}})));
 const normalized=products.map(p=>({...p, _id: new ObjectId()}));
 // Resets only the demo products so seed results stay repeatable; orders and carts are preserved.
 await db.collection("products").deleteMany({});
 const result=await validateAndImport(normalized,db.collection("products") as never);
 if(result.errors.length)throw new Error(`Seed data rejected: ${JSON.stringify(result.errors)}`);
 console.log(`Seeded ${categories.length} categories and ${result.imported} placeholder products.`);
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(async()=>{if(process.env.MONGODB_URI)await (await getClient()).close()});
