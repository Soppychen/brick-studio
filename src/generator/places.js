import { colors } from './figures.js'
const {red,orange,yellow,blue,navy,sky,aqua,leaf,green,pink,rose,purple,snow,cream,bread,cocoa,wood,grey,silver,steel,dark}=colors

function tower(s,x,z,h,c,roof) {
  s.box(x-2,0,z-2,5,h,5,c)
  for(let y=2;y<h;y+=5) {
    s.box(x,y,z+2,1,2,1,navy)
    for (const i of [-1,1]) s.box(x+2*i,y,z,1,2,1,navy)
  }
  s.box(x-3,h,z-3,7,1,7,cream)
  for(let i=0;i<3;i++) s.box(x-3+i,h+1+i,z-3+i,7-2*i,1,7-2*i,roof)
  s.box(x,h+4,z,1,3,1,yellow)
  s.box(x+1,h+5,z,2,2,1,red)
}

export function architecture(s,kind,{paint,trim,roof,stories}) {
  if(kind==='castle') {
    const c=paint||'#f8e7c7',r=roof||trim||'#496ae1'
    s.box(-6,0,-5,13,6,2,c)
    s.box(-6,0,-3,2,6,7,c);s.box(5,0,-3,2,6,7,c)
    s.box(-6,0,3,13,6,2,c)
    for(let x=-6;x<=6;x+=2) s.box(x,6,3,1,1,2,c)
    s.box(-1,0,3,3,4,2,null)
    s.box(0,4,3,1,1,2,null)
    for(const i of [-1,1]) {
      tower(s,6*i,4,9,c,r)
      tower(s,6*i,-4,12,c,r)
      s.box(i*2,0,4,1,4,1,wood)
      s.put(i*2,3,5,yellow)
    }
    tower(s,0,-1,15,c,r)
    s.box(-1,0,5,3,1,4,bread)
  } else if(kind==='lighthouse') {
    const c=paint||red
    for(let y=0;y<=15;y++) {
      const r=y<2?4:y<8?3:2
      for(let x=-r;x<=r;x++) for(let z=-r;z<=r;z++)
        if(x*x+z*z<=(r+.28)**2) s.put(x,y,z,y===0?steel:y>=15?navy:y%6<3?c:snow)
    }
    s.box(-1,0,3,3,4,1,navy)
    for(let y of [5,10]) s.box(0,y,y===5?3:2,1,2,1,sky)
    s.box(-3,15,-3,7,1,7,dark)
    s.box(-2,16,-2,5,3,5,trim||yellow)
    for(let i of [-2,2]) for(let j of [-2,2]) s.box(i,16,j,1,3,1,dark)
    for(let r=3;r>=0;r--) s.box(-r,22-r,-r,1+2*r,1,1+2*r,c)
  } else if(kind==='pyramid') {
    for(let i=0;i<10;i++) {
      const r=9-i
      s.box(-r,i,-r,2*r+1,1,2*r+1,i===9?yellow:i%3===0?(trim||bread):(paint||cream))
      if(r>2) s.box(2-r,i,2-r,2*r-3,1,2*r-3,null)
    }
    s.box(-1,0,8,3,2,2,cocoa)
  } else if(kind==='pagoda') {
    const c=paint||red,a=roof||trim||'#315a70'
    const floors=stories||4
    for(let level=0;level<floors;level++) {
      const r=floors+1-level,y=level*5
      s.box(-r,y,-r,2*r+1,3,2*r+1,cream)
      for (const i of [-1,1]) {
        for(let j=-r;j<=r;j+=2){
          s.box(j,y,i*r,1,3,1,c);s.box(i*r,y,j,1,3,1,c)
        }
      }
      for (let j=0;j<2;j++) {
        const k=r+2-j
        s.box(-k,y+3+j,-k,2*k+1,1,2*k+1,a)
      }
      for(const i of [-1,1]) for(const j of [-1,1]) s.put(i*(r+2),y+4,j*(r+2),a)
    }
    s.box(-2,floors*5,-2,5,1,5,a)
    s.box(-1,floors*5+1,-1,3,1,3,a)
    s.box(0,floors*5+2,0,1,3,1,yellow)
  } else if(kind==='tower'||kind==='pearl') {
    const pearl=kind==='pearl',c=paint||(pearl?silver:steel),a=trim||(pearl?rose:bread)
    for (let y=0;y<24;y++) {
      const r=Math.round(6*(1-y/24)**2)
      for(const i of [-1,1]) for(const j of [-1,1]) s.box(i*r-1,y,j*r-1,2,1,2,c)
      if (y===6||y===12||y===20) s.box(-r-2,y,-r-2,4+2*r,1,4+2*r,a)
    }
    if(pearl) {
      for (const [y,r] of [[6,5],[18,3.8],[24,2]]) s.oval(0,y,0,r,r*.85,r,a)
    } else {
      s.box(-1,21,-1,3,2,3,a)
      s.box(-4,5,-4,8,1,8,c)
    }
    s.box(0,23,0,1,5,1,c)
  } else if(kind==='bridge') {
    const c=paint||red
    for(const i of [-1,1]) {
      s.box(i*7-2,0,-3,5,2,7,grey)
      for(const j of [-1,1]) s.box(i*7-1,2,j<0?-3:2,3,10,2,c)
      s.box(i*7-1,10,-2,3,2,5,c)
      for(let x=-12;x<=12;x++) {
        const h=Math.round(5+5*(Math.abs(x)>7?(12-Math.abs(x))/5:(Math.abs(x)/7)**2))
        if(x%2===0 && Math.abs(x)!==6 && Math.abs(x)!==8) s.box(x,4,i*3,1,h-3,1,silver)
        s.put(x,h,i*3,c)
      }
    }
    s.box(-13,3,-3,27,1,7,steel)
    for(let x=-12;x<=12;x+=3) s.box(x,3,0,2,1,1,snow)
  } else if(kind==='windmill') {
    for(let i=0;i<10;i++) {
      const r=i<5?4:3
      s.box(-r,i,-r,2*r+1,1,2*r+1,paint||cream)
    }
    s.box(-1,0,4,3,4,1,cocoa)
    for(let i=0;i<5;i++) s.box(-5+i,10+i,-5+i,11-i*2,1,11-i*2,roof||red)
    for(let i=0;i<4;i++) for(let j=0;j<=7;j++) {
      const x=[1,0,-1,0][i],y=[0,1,0,-1][i]
      s.put(x*j,9+y*j,5,wood)
      if(j>1) s.put(x*j+y,9+y*j-x,5,trim||snow)
    }
    s.box(-1,8,3,3,3,4,yellow)
  } else {
    const floors=stories||(kind==='shop'?2:5),c=paint||grey
    for(let k=0;k<floors;k++) {
      const y=4*k
      s.box(-5,y,-4,11,4,9,c)
      s.box(-5,y+3,-4,11,1,9,trim||snow)
      for(let x=-4;x<5;x+=3) s.box(x,y+1,4,2,2,1,sky)
      for(let z=-3;z<4;z+=3) for(const i of [-5,5]) s.box(i,y+1,z,1,2,2,navy)
    }
    s.box(-1,0,4,3,3,1,dark)
    s.box(-2,floors*4,-2,5,2,5,roof||steel)
    if(kind==='shop') for(let x=-5;x<=5;x++) s.box(x,3,4,1,1,3,x%2?red:snow)
  }
}

export function garden(s,kind,{paint,trim}) {
  const blossom=kind==='cherry'
  if (['tree','cherry','pine','xmas'].includes(kind)) {
    s.box(-1,0,-1,3,8,3,cocoa)
    if (kind==='xmas'||kind==='pine') {
      for(let y=0;y<12;y++) {
        const r=[6,5,4,3,5,4,3,2,3,2,1,0][y]
        for(let x=-r;x<=r;x++) for(let z=-r;z<=r;z++) {
          if (x*x+z*z>(r+.4)**2) continue
          const bauble=kind==='xmas' && (x+z*3+y*2)%7===0 && x*x+z*z>=(r-1)**2
          s.put(x,y+3,z,bauble?((x+z)%2?red:yellow):paint||[green,'#29ac55','#50bf37'][Math.floor(y/4)])
        }
      }
      if(kind==='xmas') {s.box(0,15,0,1,3,1,yellow);s.box(-1,16,0,3,1,1,yellow)}
    } else {
      const c=paint||(blossom?pink:leaf),a=trim||(blossom?'#ffbddc':green)
      for(const i of [-1,1]) {
        s.box(i<0?-4:1,4,-1,4,2,3,cocoa)
        s.oval(i*4,8,0,3.6,3.25,3.75,i>0?c:a)
      }
      s.oval(0,10,0,4.85,4.15,4.5,c)
      s.oval(0,8,3,3.5,2.75,2.55,a)
      for(const [x,y,z] of [[0,8,5],[-4,8,3],[3,10,3],[-1,12,3],[5,7,2]]) s.put(x,y,z,blossom?snow:red)
    }
  } else if (kind==='mushroom') {
    s.oval(0,3,0,3.2,3.85,3.2,cream,3)
    s.oval(0,7,0,6,3,6,paint||red)
    s.box(-3,5,-3,7,1,7,cream)
    for (const [x,y,z] of [[0,9,3],[4,8,3],[-4,8,3],[-2,7,5],[3,9,-2],[-4,8,-3]]) s.box(x,y,z,2,1,1,trim||snow)
  } else {
    const cactus=kind==='cactus'
    s.box(-2,0,-2,5,3,5,wood);s.box(-3,3,-3,7,1,7,trim||bread)
    s.box(-2,3,-2,5,1,5,cocoa)
    if(cactus) {
      s.box(-1,4,-1,3,8,3,paint||green)
      for(const i of [-1,1]) {
        s.box(i<0?-4:1,6,0,4,2,1,paint||green)
        s.box(i*4,6,0,1,3+(i>0?1:0),1,paint||green)
      }
      s.oval(0,12,0,1.4,1.4,1.4,pink)
    } else {
      s.box(0,4,0,1,9,1,green)
      for(const i of [-1,1]) s.oval(2*i,6+i,0,2.3,1.2,1.25,leaf)
      const center=kind==='sunflower'?cocoa:yellow
      const c=paint||(kind==='sunflower'?yellow:rose)
      for(let j=0;j<8;j++) {
        const angle=j*Math.PI/4
        s.oval(3.5*Math.sin(angle),12+3*Math.cos(angle),0,1.76,1.6,1.2,c)
      }
      s.oval(0,12,1,2.6,2.3,1.5,center)
    }
  }
}
