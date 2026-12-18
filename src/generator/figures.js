// Hand-authored, parameterised sculptures in stud space. +Z faces the viewer.
// Face details replace voxels in the hull so they can be recoloured separately.
export const colors={
  red:'#ed4035', coral:'#ff6753', orange:'#ff9226', yellow:'#ffcf32', blue:'#287ce5',
  navy:'#293e78', sky:'#60cdf5', aqua:'#11bcb0', mint:'#a5edcb', leaf:'#65ca40',
  green:'#19995c', pink:'#ff8ea9', rose:'#eb4883', purple:'#8960e8', lilac:'#c0adff',
  snow:'#fffdf4', cream:'#ffe2a9', bread:'#f4b351', cocoa:'#90532e', wood:'#b97345',
  grey:'#acbed3', silver:'#d3e0ea', steel:'#536881', dark:'#26334c', black:'#192339',
}
const {red,orange,yellow,blue,navy,sky,aqua,leaf,green,pink,rose,purple,snow,cream,bread,cocoa,wood,grey,silver,steel,dark,black}=colors

export function animals(s,kind,{paint,trim,scarf,hat}) {
  const main=paint||({cat:orange,panda:snow,bear:wood,rabbit:snow,fox:'#ef6a26',koala:grey,
    dog:bread,pig:pink,tiger:orange,hamster:bread,lion:yellow,mouse:grey})[kind]
  const ear=({panda:black,dog:cocoa,koala:grey,mouse:grey,lion:cocoa})[kind]||main
  const nose=kind==='panda'||kind==='dog'||kind==='bear'||kind==='koala'?black:rose
  const bib=trim||(['pig','rabbit','panda'].includes(kind)?'#fff2d8':snow)
  const panda=kind==='panda'
  const stripe=kind==='tiger'?black:kind==='cat'?'#ca6426':main
  // Seated hind legs, boots and tail.
  s.oval(0,3,0,4,3.7,3.4,main,2.7)
  s.box(-2,1,3,5,4,1,bib)
  for (const i of [-1,1]) {
    s.oval(3*i,1,1,1.8,1.65,2.85,panda?black:main,3)
    s.box(3*i-1,0,3,3,2,2,panda?black:bib)
    s.box(2*i,0,4,1,1,1,panda?grey:pink)
    s.box(4*i,3,0,1,3,3,panda?black:main)
  }
  if (kind==='cat'||kind==='tiger'||kind==='fox'||kind==='dog') {
    s.box(3,1,-3,4,2,2,main)
    s.box(6,2,-3,2,4,2,main)
    s.box(6,5,-3,2,2,2,bib)
  }
  if (panda) s.box(-3,4,-2,7,2,5,black)
  if (scarf) {
    s.box(-4,5,-3,9,1,8,scarf)
    s.box(1,2,4,2,3,1,scarf)
    s.box(1,2,4,2,1,1,yellow)
  }
  if (kind==='lion') s.oval(0,9,-1,6.5,5.55,4.6,cocoa,3)
  s.oval(0,9,0,5.4,3.9,4.35,main,3.2)
  s.box(-3,7,4,7,4,1,main)
  s.box(-2,6,3,5,2,2,bib)
  for (const i of [-1,1]) {
    if (kind==='rabbit') {
      s.box(i*3-1,11,-1,3,7,3,main)
      s.box(i*3,13,1,1,4,1,pink)
      s.box(i*3,18,-1,1,1,2,main)
    } else if (['cat','fox','tiger'].includes(kind)) {
      for(let k=0;k<4;k++) s.box(i<0?-5:2+k,11+k,-1,4-k,1,4-k%2,main)
      s.box(i*4,12,2,1,2,1,pink)
      if (kind==='tiger'||kind==='cat') {
        s.box(i*4,9,3,1,1,1,stripe)
        s.box(i*2,11,3,1,2,1,stripe)
      }
      if (kind==='fox') s.box(i*3-1,7,3,3,1,1,bib)
    } else if(kind==='dog') {
      s.oval(i*5,9,0,1.8,3.6,2.3,ear,3)
    } else {
      const r=['koala','mouse'].includes(kind)?2.8:2
      s.oval(i*4,12,0,r,r,1.65,ear)
      if(!panda) s.oval(i*4,12,1,r*.59,r*.64,.65,pink)
    }
    if (panda) s.oval(i*3,9,3,1.9,1.8,1.3,black,3)
    s.box(i*2,9,4,1,2,1,black)
    if (panda) s.put(i*3,10,4,snow)
    else s.put(i*3,8,4,pink)
  }
  if (kind==='cat'||kind==='tiger') s.box(0,11,3,1,2,1,stripe)
  if (kind==='pig') {
    s.box(-1,7,5,3,2,1,'#ff7798')
    for(const i of [-1,1]) s.put(i,8,5,rose)
  } else {
    s.box(-1,7,4,3,2,1,bib)
    s.put(0,8,4,nose)
    s.put(0,7,4,cocoa)
    if (kind==='koala') s.put(0,9,4,black)
  }
  if(hat) cap(s,13,hat)
}

function cap(s,y,color) {
  s.box(-3,y,-3,7,1,7,snow)
  s.box(-2,y+1,-2,5,2,5,color)
  s.box(-1,y+3,-1,3,1,3,color)
  s.put(0,y+4,0,snow)
}

export function character(s,kind,{paint,trim,scarf,hat}) {
  if (kind==='robot'||kind==='astronaut') {
    const space=kind==='astronaut',c=paint||(space?snow:aqua),a=trim||(space?orange:yellow)
    for(const i of [-1,1]) {
      s.box(i*2-1,0,-2,3,2,6,space?grey:dark)
      s.box(i*2-1,1,-1,3,3,3,c)
      s.box(i*2-1,1,2,3,1,2,a)
      s.box(i*5-1,4,-1,3,3,3,c)
      s.box(i*5,3,0,1,2,2,grey)
      s.box(i*5-1,2,-1,3,2,3,space?snow:steel)
      s.box(i*5-1,3,1,3,1,1,a)
    }
    s.box(-3,4,-2,7,4,5,c)
    s.box(-2,5,3,5,2,1,space?steel:navy)
    s.put(-1,6,3,red);s.put(0,6,3,a);s.put(1,6,3,sky)
    s.box(-2,8,-2,5,1,5,steel)
    if(space) s.box(-3,4,-4,7,6,2,grey)
    s.oval(0,11,0,5.5,3.5,3.8,c,space?2.7:4.6)
    s.box(-3,10,3,7,3,1,space?navy:dark)
    for (const i of [-1,1]) {
      s.box(i*5,10,-1,1,3,3,a)
      if (!space) s.box(i*2,11,3,1,2,1,'#59f4ff')
    }
    if(space) {
      s.box(-3,12,3,5,1,1,sky)
      s.put(-2,11,3,snow)
    } else {
      s.box(-1,9,3,3,1,1,snow)
      s.box(0,14,0,1,2,1,steel)
      s.oval(0,16,0,1.2,1.25,1.2,a)
    }
  } else if (kind==='snowman') {
    const main=paint||snow
    s.oval(0,4,0,5,4.8,5,main)
    s.oval(0,10,0,3.7,3.4,3.7,main)
    s.box(-3,7,-3,7,1,7,scarf||trim||red)
    s.box(2,5,4,2,3,1,scarf||trim||red)
    for (const i of [-1,1]) {
      s.put(i,11,3,black)
      s.box(i<0?-7:4,5,0,4,1,1,cocoa)
      s.put(i*7,6,0,cocoa)
    }
    s.box(0,10,3,1,1,3,orange)
    for (const y of [3,5]) s.put(0,y,4,black)
    cap(s,13,hat||navy)
  } else if (kind==='elephant') {
    const c=paint||'#93afd3'
    for (const i of [-1,1]) for (const j of [-1,1]) s.box(i*3-1,0,j*3-1,3,4,3,c)
    s.oval(0,5,-1,5.2,3.7,6,c,2.6)
    s.oval(0,7,4,4.25,3.8,3.9,c,2.7)
    for (const i of [-1,1]) {
      s.oval(i*5,7,3,2.6,3.7,1.6,c)
      s.oval(i*5,7,4,1.9,2.6,.6,trim||pink)
      s.box(i*2,7,7,1,2,1,black)
      s.box(i*2,5,7,1,1,3,cream)
    }
    s.box(-1,2,7,3,6,2,c)
    s.box(-1,2,9,3,2,2,c)
    s.box(-1,4,10,3,1,1,c)
  } else if (kind==='dino'||kind==='dragon'||kind==='giraffe') {
    const long=kind==='giraffe',c=paint||(long?yellow:leaf),a=trim||(long?wood:orange)
    for (const i of [-1,1]) for (const j of [-1,1]) {
      s.box(i*2-1,0,j*3-1,2,5,2,c)
      s.box(i*2-1,0,j*3-1,2,1,3,long?cocoa:cream)
    }
    s.oval(0,5,0,3.65,3.1,6,c)
    const head=long?15:10
    s.box(-1,6,2,3,head-5,3,c)
    s.oval(0,head,5,3.25,2.7,3.2,c,3.2)
    s.box(-2,head-1,7,5,2,3,long?cream:c)
    for(const i of [-1,1]) {
      s.put(i,head,9,cocoa);s.put(i*2,head+1,7,black)
      s.box(i*2,head+2,4,1,2,1,a)
      s.box(i*3,5,0,1,2,2,a)
      if (long) s.box(i,10,4,1,2,1,a)
      if (kind==='dragon') for (let k=0;k<4;k++) s.box(i*(k+3),6+k,-3+k,1,2,6-k,a)
    }
    for(let k=0;k<4;k++) {
      s.box(-1,5-k,-6-k,3,2,3,c)
      if(!long) s.box(0,8-(k>2?1:0),2-k*2,1,2,1,a)
    }
  } else if (['whale','fish','shark'].includes(kind)) {
    const c=paint||(kind==='fish'?orange:kind==='shark'?steel:blue),a=trim||snow
    s.oval(0,4,0,6.7,4.55,4.2,c)
    s.oval(0,1,1,5.3,1.7,3.2,a)
    for (let k=0;k<4;k++) s.box(-7-k,3-k,-1,1,3+2*k,3,c)
    for (const i of [-1,1]) {
      s.put(4,5,3*i,black);s.box(-1,3,4*i-(i<0?1:0),3,1,2,c)
      if (kind==='fish') s.box(1,2,3*i,1,5,1,a)
      if (kind==='whale') s.box(i,11,0,2,1,1,sky)
    }
    if(kind==='whale') s.box(0,9,0,1,3,1,sky)
    else s.box(-2,8,0,3,2,1,c)
  } else {
    const isDuck=kind==='duck',penguin=kind==='penguin',hen=kind==='hen'
    const c=paint||(penguin?dark:hen?snow:isDuck?yellow:sky)
    for (const i of [-1,1]) s.box(i*2-1,0,0,3,1,4,orange)
    s.oval(0,4,0,4.4,4.1,4.7,c)
    s.oval(0,8,1,3.6,3.35,3.5,c)
    if(penguin) s.oval(0,4,3,3.4,3.3,1.8,trim||snow)
    for (const i of [-1,1]) {
      s.oval(i*4,4,0,1.5,2.6,2.2,trim||(isDuck?bread:c))
      s.box(i*2,8,4,1,2,1,black)
    }
    s.box(-1,7,4,3,1,isDuck?3:2,orange)
    if(hen) s.box(0,11,0,1,2,3,red)
    if(scarf) s.box(-3,6,-2,7,1,7,scarf)
    if(hat) cap(s,11,hat)
  }
}
