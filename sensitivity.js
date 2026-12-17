const key='bellfall.look.v1';
function value(raw){
 const n=Number(raw);
 return Number.isFinite(n)&&n>=20&&n<=250?Math.round(n/5)*5:100
}
export function readSensitivity(){
 try{return value(localStorage.getItem(key))}catch{return 100}
}
export function setSensitivity(raw){
 const n=value(raw);
 try{localStorage.setItem(key,String(n))}catch{/* Private browsing may block storage. */}
 return n
}
// Scale manual deltas only. Lock-on rotation and cinematic lenses stay stable.
export function scaledView(game,percent,x,y){
 const k=percent/100;
 game.changeView(x*k,y*k)
}
