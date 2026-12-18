import { colors } from './figures.js'
const {red,coral,orange,yellow,blue,navy,sky,aqua,leaf,green,pink,rose,purple,snow,cream,bread,cocoa,wood,grey,silver,steel,dark,black}=colors

function cylinder(s,y,r,h,c,inner=0) {
  for(let x=-r;x<=r;x++) for(let z=-r;z<=r;z++) {
    const d=Math.hypot(x,z)
    if(d<=r+.26 && d>=inner) s.box(x,y,z,1,h,1,c)
  }
}

export function kitchen(s,kind,{paint,trim}) {
  if(kind==='cake'||kind==='burger'||kind==='pizza'||kind==='donut') {
    if(kind==='cake') {
      for (let y=0;y<6;y++) cylinder(s,y,6,1,[cream,paint||pink,snow,cream,paint||pink,snow][y])
      for(const [x,z] of [[4,0],[2,4],[-2,4],[-4,0],[2,-4],[-2,-4]]) {
        s.oval(x,6,z,1.2,1.3,1.2,trim||red)
        s.put(x,7,z,leaf)
      }
      s.box(0,6,0,1,3,1,sky);s.put(0,9,0,yellow)
    } else if(kind==='burger') {
      for(const [y,c] of [bread,paint||leaf,cocoa,yellow,red,green,bread,bread].entries()) {
        cylinder(s,y,[5,6,5,6,5,6,5,4][y],1,c)
      }
      cylinder(s,8,3,1,'#ffbf5e')
      for(const [x,z] of [[-2,0],[0,-1],[2,0],[1,2],[-1,2]]) s.put(x,8,z,cream)
    } else if(kind==='donut') {
      for (let k=0;k<4;k++) cylinder(s,k,k===0||k===3?5:6,1,k<2?bread:paint||pink,2)
      for(let i=0;i<12;i++) s.put(Math.round(4*Math.cos(i*.5236)),3,Math.round(4*Math.sin(i*.5236)),[snow,yellow,red,sky][i%4])
    } else {
      cylinder(s,0,8,1,bread);cylinder(s,1,7,1,paint||yellow)
      for(const [x,z] of [[0,0],[3,3],[4,-2],[-3,4],[-4,-1],[-1,-4]]) {
        s.box(x-1,1,z-1,2,1,2,red);s.put(x+1,1,z,green)
      }
    }
  } else if (['apple','pear','orange','peach','melon','strawberry','pineapple'].includes(kind)) {
    const c=paint||({pear:leaf,orange,peach:pink,melon:green,pineapple:yellow})[kind]||red
    const tall=kind==='pineapple',berry=kind==='strawberry'
    const y=tall?6:4
    s.oval(0,y,0,5.1,y+.68,5.1,c)
    if(berry) s.oval(0,6,0,5.55,3.2,5.55,c)
    if(kind==='pear') s.oval(0,7,0,3.4,3.45,3.4,c)
    for (const p of s.points.values()) {
      if(kind==='melon' && (p.x+p.z*2)%5===0) p.color=leaf
      if((tall||berry) && Math.abs(p.x*5+p.y*3+p.z*7)%15===1) p.color=tall?orange:cream
    }
    const lid=kind==='pear'?10:2*y+1
    if(kind!=='melon') {
      s.box(0,lid-1,0,1,3,1,cocoa)
      s.oval(2,lid+1,0,2.2,1.1,1.4,trim||leaf)
      if(tall||berry) for(const i of [-1,1]) {
        s.oval(2*i,lid,0,2.2,tall?3:1,1.4,green)
        s.oval(0,lid,2*i,1.4,tall?4:1,2.1,leaf)
      }
    }
  } else if(kind==='icecream') {
    for(let y=0;y<7;y++) cylinder(s,y,Math.floor(y/2),1,y%2?cream:bread)
    s.oval(0,8,0,4.6,3.7,4.6,paint||pink)
    s.oval(0,11,0,3.4,2.5,3.4,trim||cream)
    s.oval(0,14,0,1.45,1.4,1.45,red)
  } else {
    const c=paint||({cup:aqua,vase:blue,bowl:sky,bottle:green,teapot:red})[kind]||aqua
    const profile=({cup:[3,4,4,4,4,4,4,4],bowl:[2,3,4,5,6],vase:[3,4,5,5,5,5,4,3,2,2,2,3],
      bottle:[3,3,3,3,3,3,3,3,2,1,1,1,2],teapot:[3,4,5,5,5,4,4,3,1]})[kind]
    for(const [y,r] of profile.entries()) {
      const band=kind==='bottle'?y===4||y===5:y===profile.length-1||y===2
      cylinder(s,y,r,1,band?trim||snow:c,y && !['bottle','teapot'].includes(kind)?Math.max(1,r-1.45):0)
    }
    if(kind==='cup'||kind==='teapot') {
      s.box(4,2,-1,4,1,3,c);s.box(4,6,-1,4,1,3,c)
      s.box(7,3,-1,2,3,3,c)
      if(kind==='teapot') for(let k=0;k<4;k++) s.box(-6-k,3+k,-1,3,2,3,c)
    }
  }
}

export function everyday(s,kind,{paint,trim}) {
  const c=paint||({gift:red,heart:red,star:yellow,camera:'#1bbbab',tv:dark,phone:navy,sofa:blue,
    bed:sky,book:red,clock:yellow,diamond:aqua})[kind]||wood
  const a=trim||cream
  if(kind==='gift') {
    s.box(-4,0,-4,9,7,9,c)
    s.box(-5,7,-5,11,2,11,c)
    for(let y=0;y<9;y++) {
      const r=y<7?4:5
      s.box(-1,y,-r,3,1,2*r+1,a);s.box(-r,y,-1,2*r+1,1,3,a)
    }
    for(const i of [-1,1]) s.oval(i*2,10,0,2.4,1.65,1.6,a)
    s.box(0,9,0,1,2,1,yellow)
  } else if(kind==='heart'||kind==='star'||kind==='diamond') {
    const rows=kind==='heart'?['  xxx   xxx  ',' xxxxx xxxxx ','xxxxxxxxxxxxx','xxxxxxxxxxxxx',' xxxxxxxxxxx ','  xxxxxxxxx  ','   xxxxxxx   ','    xxxxx    ','     xxx     ','      x      ']:
      kind==='star'?['      x      ','     xxx     ','     xxx     ','xxxxxxxxxxxxx',' xxxxxxxxxxx ','  xxxxxxxxx  ','   xxxxxxx   ','  xxxxxxxxx  ','  xxx   xxx  ','  x       x  ']:
      ['  xxxxxxxxx  ',' xxxxxxxxxxx ','xxxxxxxxxxxxx',' xxxxxxxxxxx ','  xxxxxxxxx  ','   xxxxxxx   ','    xxxxx    ','     xxx     ','      x      ']
    rows.forEach((row,y)=>[...row].forEach((v,x)=>{
      if(v==='x') {
        const deep=rows[y-1]?.[x]==='x' && rows[y+1]?.[x]==='x' && row[x+1]==='x' && row[x-1]==='x'
        s.box(x,rows.length-1-y,deep?-2:-1,1,1,deep?5:3,x===3&&y===2?trim||snow:c)
      }
    }))
  } else if(kind==='camera') {
    s.box(-6,0,-2,13,7,5,c);s.box(-6,5,-2,13,2,5,trim||silver)
    s.box(-2,7,-1,5,1,3,dark);s.box(3,7,0,2,1,2,red)
    s.box(-5,5,2,2,1,1,snow)
    s.oval(0,3,3,3.6,3.2,2.2,black,3)
    s.oval(0,3,5,2.55,2.55,1.4,grey,3)
    s.oval(0,3,6,1.92,1.85,1.05,navy)
    s.put(-1,4,6,sky)
  } else if(kind==='tv'||kind==='phone'||kind==='computer') {
    const phone=kind==='phone',h=phone?15:9,w=phone?4:8,y=phone?0:3
    s.box(-w,y,0,2*w+1,h,2,c)
    s.box(-w+1,y+1,1,2*w-1,h-2,1,trim||sky)
    s.box(-w+1,y+1,1,2*w-1,2,1,aqua)
    s.box(-w+1,y+2,1,4,1,1,leaf);s.box(-w+2,y+3,1,2,1,1,leaf)
    s.box(w-3,y+h-4,1,2,2,1,yellow)
    if(phone) {s.put(0,0,1,snow);s.box(-1,h-1,1,3,1,1,black)}
    else {s.box(-4,0,-1,9,1,4,steel);s.box(-1,1,0,3,2,2,steel)}
    if(kind==='computer') s.box(-6,0,4,13,1,4,grey)
  } else if(kind==='clock') {
    s.oval(0,5,0,6.68,5.75,2.45,c,2.4)
    s.oval(0,5,2,5.68,4.83,1.05,trim||snow)
    s.box(0,5,3,1,4,1,dark);s.box(0,5,3,4,1,1,dark)
    s.put(0,5,3,red)
    for(const i of [-1,1]) s.oval(i*4,10,0,2.1,1.35,2,c)
  } else if(kind==='book') {
    s.box(-5,0,-6,11,4,13,c)
    s.box(-4,1,-6,10,2,13,cream)
    s.box(-2,3,-4,6,1,2,trim||yellow)
  } else {
    const chair=kind==='chair',table=kind==='table',bed=kind==='bed'
    const w=chair?4:7,d=bed?8:4,y=table?6:chair?4:2
    for (const x of [-w+1,w-2]) for (const z of [-d,d-1]) s.box(x,0,z,2,y,2,cocoa)
    s.box(-w,y,-d,2*w+1,table?1:2,2*d+1,c)
    if (!table) s.box(-w,y+2,-d,2*w+1,bed?3:5,2,c)
    if(bed) {
      s.box(-w,y+2,-1,w*2+1,1,d+2,a)
      for(const i of [-1,1]) s.box(i*3-2,y+2,-5,5,1,3,snow)
    } else if(!chair && !table) {
      for (const x of [-w,w-1]) s.box(x,y+1,-d,2,4,d*2+1,c)
      for (const x of [-5,3]) s.box(x,4,-2,3,3,2,a)
    }
  }
}
