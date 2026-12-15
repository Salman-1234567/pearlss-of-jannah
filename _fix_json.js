const fs=require('fs');
const p='C:/Users/hp/Desktop/poj/data/homepage.json';
let s=fs.readFileSync(p,'utf8');
s=s.replace(/COMPLIMENTARY SHIPPING ON ORDERS ABOVE [^\d\n]*1999/,'COMPLIMENTARY SHIPPING ON ORDERS ABOVE ₹1999');
s=s.replace(/can[^\w\s']*Tt stop carrying\./,"can't stop carrying.");
s=s.replace(/modern woman [^\w\s]* graceful/,'modern woman — graceful');
s=s.replace(/Ac 2026 Pearl Purse/,'© 2026 Pearl Purse');
fs.writeFileSync(p,s,'utf8');
console.log('ok');
