import { colors } from './figures.js'

const {red,orange,yellow,blue,navy,sky,aqua,snow,cream,cocoa,wood,grey,silver,steel,dark,black}=colors
function ring(s,y,r,paint) {
  for (let x=-r;x<=r;x++) for (let z=-r;z<=r;z++)
    if (x*x+z*z<=(r+.25)**2) s.put(x,y,z,paint)
}

export function flight(s,kind,{paint,trim}) {
  const c=paint||red, a=trim||snow
  if (kind==='rocket') {
    // Ceramic hull, banded boosters, swept landing fins and a porthole.
    ring(s,0,2,orange);ring(s,1,2,steel);ring(s,2,2,navy)
    for(let y=3;y<=13;y++) ring(s,y,y===3?2:3,y===4||y===12?c:a)
    for(let i=0;i<5;i++) ring(s,14+i,[3,2,2,1,0][i],c)
    for(const i of [-1,1]) {
      for(let y=0;y<=7;y++) {
        const x=y<2?5:y<5?4:3
        s.box(i<0?-x-1:x,y,-1,2,1,3,y===1?navy:c)
      }
      s.box(i<0?-5:3,3,-1,3,2,3,c)
      s.box(-1,2,i*4,3,3,1,c)
      s.box(-1,3,i*3,3,3,1,c)
    }
    s.oval(0,9,3,2.35,2.22,1.3,navy)
    s.oval(0,9,4,1.65,1.45,.8,sky)
    s.put(-1,10,4,snow)
  } else if (kind==='ufo') {
    for(let y=0;y<4;y++) ring(s,y,[3,5,7,6][y],y===2?(paint||aqua):steel)
    s.oval(0,4,0,4.3,3.4,4.3,trim||sky)
    for (const i of [-1,1]) for(const k of [-1,1]) s.put(i*5,2,k*5,yellow)
    s.box(-2,5,3,2,1,1,snow)
  } else if (kind==='helicopter') {
    for (const i of [-1,1]) {
      s.box(i*3,0,-3,1,1,8,dark)
      for(const z of [-2,2]) s.box(i<0?-3:2,1,z,2,2,1,grey)
    }
    s.oval(0,4,1,3.5,3.1,5.7,c)
    s.oval(0,5,4,3,2.2,3,sky,2.8)
    s.box(-1,4,-10,3,2,9,c)
    s.box(0,5,-10,1,3,2,a)
    s.box(0,7,0,1,2,1,steel)
    s.box(-2,3,-3,5,1,6,c)
    s.box(-8,9,0,17,1,1,dark);s.box(0,9,-7,1,1,15,dark)
    for (const i of [-1,1]) s.put(i*8,9,0,yellow)
  } else {
    // Wings taper backwards from the cockpit.
    s.oval(0,3,0,2.75,2.2,10,a,2.5)
    s.box(-1,3,8,3,2,2,sky)
    for (const i of [-1,1]) {
      for(let j=2;j<=11;j++) {
        const sweep=Math.floor((j-2)/2)
        s.box(i*j,3,-1-sweep,1,1,j>8?3:5,j>9?c:a)
      }
      s.box(i*2,3,-5,1,1,12,c)
      for(let z=-3;z<=5;z+=2) s.put(i*2,4,z,navy)
      s.box(i*6-1,1,-2,3,2,4,c)
      s.box(i*6,1,2,1,2,1,steel)
      s.box(i<0?-4:1,4,-9,4,1,2,c)
      for (let z of [-4,5]) s.box(i,0,z,1,2,2,dark)
    }
    for(let y=0;y<4;y++) s.box(0,4+y,-9,1,1,5-y,c)
    s.put(0,6,-8,yellow)
  }
}

function wheels(s,positions,width) {
  for(const x of positions) for(const i of [-1,1]) {
    const z=i*width
    s.box(x-1,0,z,3,3,1,black)
    s.put(x,1,z,silver)
    s.box(x-1,0,z-i,3,2,1,black)
  }
}
export function vehicle(s,kind,{paint,trim,double,fast}) {
  const c=paint||({taxi:yellow,bus:yellow,truck:blue,train:'#149470',police:snow,
    camper:aqua,car:red,fire:red,rail:snow})[kind]
  const a=trim||(kind==='police'||kind==='rail'?blue:snow)
  const truck=['fire','truck'].includes(kind),bus=['camper','bus','rail'].includes(kind)
  const width=4,half=bus||truck||kind==='train'?9:7
  s.box(-half,1,-3,half*2+1,2,7,c)
  s.box(-half,1,-3,half*2+1,1,7,dark)
  if(kind==='train') {
    wheels(s,[-6,0,5],width)
    s.box(-9,2,-3,7,6,7,c);s.box(-9,8,-4,8,1,9,black)
    s.oval(2,4,0,6.9,2.66,2.95,c,3.8)
    s.oval(8,4,0,1.25,2.55,2.55,steel)
    s.box(8,4,-1,2,1,3,yellow)
    s.box(4,6,-1,2,3,3,dark);s.box(3,9,-2,4,1,5,red)
    s.box(-1,6,-1,2,2,3,yellow)
    for (const i of [-1,1]) {
      s.box(-8,5,i*3,4,2,1,sky)
      s.box(-8,3,i*3,16,1,1,red)
      s.box(-6,1,i*4,12,1,1,red)
    }
    return
  }
  wheels(s,[-half+3,half-3],width)
  s.box(-half,2,-3,half*2+1,2,7,c)
  if (bus) {
    const roof=double?11:8
    s.box(-half,4,-3,2*half+1,roof-4,7,c)
    for (let y=5;y<roof;y+=3) {
      for (let x=-half+1;x<half-1;x+=3)
        s.box(x,y,-3,2,2,7,sky)
      s.box(half,y,-2,1,2,5,sky)
    }
    s.box(-half,roof,-3,half*2+1,1,7,a)
    if (kind==='camper') s.box(-4,roof+1,-2,5,1,5,grey)
    if (kind==='rail') {
      s.box(-half-1,2,-3,1,3,7,c);s.box(half+1,2,-3,1,3,7,c)
      for (let k=0;k<3;k++) s.box(half+k,2,-2,1,4-k,5,c)
    } else {
      s.box(3,3,3,3,5,1,navy)
      s.box(4,4,3,1,3,1,sky)
    }
  } else if (truck) {
    s.box(4,4,-3,6,4,7,c)
    s.box(5,5,-3,3,2,7,sky);s.box(9,5,-2,1,2,5,sky)
    s.box(-9,4,-3,12,kind==='fire'?3:4,7,kind==='fire'?c:a)
    if(kind==='fire') {
      for(const i of [-1,1]) {
        s.box(-8,4,3*i,8,2,1,grey)
        s.box(-9,7,2*i,14,1,1,snow)
        s.put(7,8,2*i,i===1?blue:red)
      }
      for(let x=-9;x<5;x+=2) s.box(x,7,-1,1,1,3,snow)
    }
  } else {
    const tall=fast?1:2
    s.box(-4,4,-3,8,tall,7,sky)
    s.box(-3,4+tall,-3,6,1,7,kind==='police'?a:c)
    for(const x of [-4,-1,3]) for (const i of [-1,1]) s.box(x,4,3*i,1,tall,1,c)
    if (fast) s.box(-7,4,-3,2,1,7,dark)
    if (kind==='police') {s.box(-1,7,-2,2,1,2,red);s.box(-1,7,0,2,1,2,blue)}
    if (kind==='taxi') s.box(-1,7,-1,2,1,3,black)
    if (trim||fast) for (const x of [-7,4]) s.box(x,3,0,4,1,1,a)
  }
  for (const i of [-1,1]) {
    s.box(-half,3,3*i,2*half+1,1,1,a)
    s.put(-half,3,3*i,red)
    s.box(half,3,i<0?-3:2,1,1,2,yellow)
  }
  s.box(half,2,-1,1,1,3,steel)
  s.put(half,2,0,snow)
}

export function vessel(s,kind,{paint,trim}) {
  const c=paint||red,a=trim||snow
  for(let y=0;y<4;y++) {
    s.box(-6-y,y,-y-1,13+2*y,1,3+2*y,y===2?a:c)
    s.box(7+y,y,-y,1,1,y*2+1,y===2?a:c)
  }
  s.box(-8,4,-3,17,1,7,cream)
  if (kind==='sail') {
    s.box(0,5,0,1,13,1,cocoa)
    for(let y=5;y<=15;y++) {
      const span=Math.max(1,Math.round((16-y)*.72))
      s.box(1,y,0,span,1,1,y===7||y===12?c:a)
      if (y<14) s.box(-span+1,y,0,span-1,1,1,y===9?yellow:a)
    }
    s.box(-3,16,0,3,2,1,c)
  } else {
    for(let i=0;i<2;i++) {
      s.box(-6+i*2,5+i*3,-3+i,13-4*i,3,7-i*2,a)
      for(let x=-5+i*2;x<6-i*2;x+=2) s.box(x,6+i*3,-3+i,1,1,7-2*i,sky)
    }
    for (let x of [-3,1]) {s.box(x,11,-1,2,2,3,c);s.box(x,13,-1,2,1,3,dark)}
  }
}
