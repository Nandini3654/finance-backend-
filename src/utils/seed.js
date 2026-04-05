// src/utils/seed.js
const { initDB } = require('../config/database');
const userModel = require('../models/userModel');
const recordModel = require('../models/recordModel');
const CATEGORIES = ['Salary','Freelance','Rent','Groceries','Utilities','Transport','Entertainment','Healthcare'];
function randomBetween(min,max){return parseFloat((Math.random()*(max-min)+min).toFixed(2));}
function randomDate(start,end){const d=new Date(start.getTime()+Math.random()*(end.getTime()-start.getTime()));return d.toISOString().slice(0,10);}
async function seed(){
  await initDB();
  console.log('🌱  Seeding database ...');
  const users=[
    {name:'Alice Admin',email:'admin@demo.com',password:'admin123',role:'admin'},
    {name:'Bob Analyst',email:'analyst@demo.com',password:'analyst123',role:'analyst'},
    {name:'Carol Viewer',email:'viewer@demo.com',password:'viewer123',role:'viewer'}
  ];
  const createdUsers=[];
  for(const u of users){
    const existing=userModel.findByEmail(u.email);
    if(existing){createdUsers.push(existing);console.log('  existing: '+u.email);}
    else{const created=await userModel.create(u);createdUsers.push(created);console.log('  created: '+u.email);}
  }
  const admin=createdUsers[0];
  const now=new Date();
  const start=new Date(now.getFullYear()-1,now.getMonth(),1);
  for(let i=0;i<60;i++){
    const type=Math.random()>0.4?'expense':'income';
    const amount=Number(type==='income'?randomBetween(500,5000):randomBetween(50,1500));
    const category=String(CATEGORIES[Math.floor(Math.random()*CATEGORIES.length)]);
    recordModel.create({amount,type:String(type),category,date:String(randomDate(start,now)),notes:'Record #'+(i+1),created_by:String(admin.id)});
  }
  console.log('  created 60 records');
  console.log('✅  Done.');
  console.log('  admin@demo.com / admin123');
  console.log('  analyst@demo.com / analyst123');
  console.log('  viewer@demo.com / viewer123');
  process.exit(0);
}
seed().catch((err)=>{console.error(err);process.exit(1);});
