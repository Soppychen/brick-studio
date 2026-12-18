import {animals,character,colors} from './figures.js'
import {vehicle,vessel,flight} from './transport.js'
import {architecture,garden} from './places.js'
import {everyday,kitchen} from './objects.js'

export const subjects=[]
function add(category,make,table) {
  for(const [id,aliases] of Object.entries(table)) {
    const [title,...others]=aliases.split('|')
    subjects.push({id,category,make,title,words:[title,...others,id]})
  }
}
add('动物',animals,{
  cat:'小猫|猫咪|橘猫|白猫|黑猫|蓝猫|花猫|奶牛猫|猫猫|小猫咪|猫|kitten|kitty',
  dog:'小狗|狗狗|小狗狗|狗|柯基|柴犬|puppy|corgi',rabbit:'兔子|小兔|兔兔|白兔|兔|bunny',
  panda:'熊猫|大熊猫|panda bear',bear:'小熊|棕熊|北极熊|泰迪熊|熊|teddy bear',
  fox:'狐狸|小狐狸|火狐',pig:'小猪|猪猪|猪|piggy',mouse:'老鼠|小鼠|鼠',
  hamster:'仓鼠|小仓鼠',koala:'考拉|树袋熊',lion:'狮子|小狮子',tiger:'老虎|小虎|虎',
})
add('动物',character,{
  penguin:'企鹅|小企鹅',duck:'小黄鸭|鸭子|鸭鸭|小鸭|鸭|duckling',hen:'小鸡|公鸡|母鸡|鸡|chicken|chick',
  bird:'小鸟|鹦鹉|麻雀|鸟|parrot',elephant:'大象|小象|象',giraffe:'长颈鹿',
  fish:'小鱼|金鱼|小丑鱼|鱼|goldfish',whale:'鲸鱼|小鲸鱼|蓝鲸|鲸',shark:'鲨鱼|大白鲨',
  dino:'恐龙|小恐龙|霸王龙|雷龙|长颈龙|dinosaur|t-rex',dragon:'飞龙|小龙|喷火龙|巨龙|龙',
})
add('伙伴',character,{robot:'机器人|机甲|小机器人|机械人|机器侠|robotic',astronaut:'宇航员|航天员|太空人|太空员|spaceman',snowman:'雪人|小雪人'})
add('交通',flight,{rocket:'火箭|火箭飞船|宇宙飞船|飞船|航天飞机|航天火箭|spaceship',plane:'飞机|客机|战斗机|喷气机|airplane|aeroplane|jet',helicopter:'直升机|直升飞机',ufo:'飞碟|外星飞船'})
add('交通',vehicle,{
  car:'汽车|小汽车|小轿车|小车|轿车|赛车|跑车|越野车|蓝车|红车|sports car|race car',
  bus:'巴士|公交车|公共汽车|大巴|巴士车|校车|双层巴士|双层公交车|school bus|double decker',
  train:'火车|小火车|蒸汽机车|列车|蒸汽火车|locomotive',rail:'高铁|动车|地铁|轻轨|磁悬浮|bullet train|subway',
  camper:'房车|面包车|露营车|van',truck:'卡车|货车|大货车|皮卡|皮卡车|lorry|pickup',
  fire:'消防车|消防汽车|fire truck|fire engine',police:'警车|警察车|police car',taxi:'出租车|的士|cab',
})
add('交通',vessel,{sail:'帆船|小帆船|三角帆船|sailboat',boat:'轮船|游轮|邮轮|游艇|小船|船|大船|汽船|ship|ferry'})
add('建筑',null,{house:'小屋|小房子|房子|房屋|别墅|小木屋|木屋|小楼|洋房|cottage|home|cabin'})
add('建筑',architecture,{
  castle:'城堡|古堡|公主城堡|宫殿|王宫|堡垒|palace',lighthouse:'灯塔|海边灯塔',
  tower:'铁塔|埃菲尔铁塔|巴黎铁塔|高塔|通讯塔|eiffel tower',pearl:'东方明珠|东方明珠塔',
  pyramid:'金字塔|埃及金字塔',pagoda:'宝塔|古塔|佛塔|中式塔|塔楼|塔|寺庙|寺院|庙|temple',
  bridge:'大桥|跨海大桥|桥梁|吊桥|桥|金门大桥',windmill:'风车|大风车|风车屋',
  building:'大楼|高楼|摩天大楼|写字楼|公寓|高楼大厦|大厦|酒店|学校|医院|skyscraper|hotel|school',
  shop:'小店|商店|商铺|咖啡店|咖啡馆|便利店|面包店|store|cafe',
})
add('花园',garden,{
  tree:'大树|小树|苹果树|果树|树木|树',pine:'松树|松柏|杉树|pine tree',xmas:'圣诞树|圣诞松树|christmas tree',
  cherry:'樱花树|樱花|桃花树|桃树|cherry blossom',mushroom:'蘑菇|小蘑菇|蘑菇屋',
  flower:'花朵|鲜花|小花|玫瑰花|玫瑰|郁金香|花盆|盆栽|一朵花|花|rose|tulip',
  sunflower:'向日葵|太阳花',cactus:'仙人掌|仙人球',
})
add('美食',null,{roujiamo:'肉夹馍|肉加馍|肉夹膜|肉夹馒头|馍|rou jia mo'})
add('美食',kitchen,{
  burger:'汉堡|汉堡包|芝士汉堡|三明治|hamburger|sandwich',cake:'蛋糕|生日蛋糕|草莓蛋糕|birthday cake',
  pizza:'披萨|比萨|披萨饼|比萨饼',donut:'甜甜圈|面包圈|doughnut',icecream:'冰淇淋|冰激凌|甜筒|冰糕|雪糕|ice cream',
  apple:'苹果|红苹果|青苹果',pear:'梨子|雪梨|梨',orange:'橙子|橘子|桔子|柑橘|tangerine',peach:'桃子|水蜜桃|桃',
  melon:'西瓜|大西瓜|watermelon',strawberry:'草莓|大草莓',pineapple:'菠萝|凤梨',
})
add('物品',kitchen,{cup:'杯子|马克杯|咖啡杯|水杯|茶杯|咖啡|杯|mug|coffee',bowl:'饭碗|汤碗|碗',bottle:'瓶子|瓶|水瓶|酒瓶',vase:'花瓶|瓷瓶',teapot:'茶壶|水壶|壶'})
add('物品',everyday,{
  chair:'椅子|椅|凳子|木椅|座椅|stool',table:'桌子|桌|餐桌|书桌|茶几|desk',sofa:'沙发|长沙发|couch',bed:'床|单人床|双人床|小床',
  gift:'礼物|礼品|礼盒|礼物盒|礼品盒|present',heart:'爱心|心形|桃心|红心',star:'星星|五角星|星形|小星星',
  diamond:'钻石|宝石|gem',clock:'闹钟|时钟|钟表|钟|alarm clock',camera:'照相机|相机|摄影机|数码相机',
  tv:'电视机|电视|television',phone:'手机|智能手机|电话|智能电话|smartphone',computer:'电脑|计算机|台式机|显示器|台式电脑|pc',
  book:'书本|书籍|书|笔记本',
})

// A second vocabulary uses the device's own colour symbols as silhouettes.
// Keep it distinct from the dimensional designs in the user interface.
const symbols=`
🦋蝴蝶 🐝蜜蜂 🐌蜗牛 🐞瓢虫 🦀螃蟹 🦐虾 🦞龙虾 🐙章鱼 🪼水母 🐚贝壳 🦑鱿鱼 🐬海豚 🐳喷鲸 🦭海豹 🐢乌龟|海龟 🐊鳄鱼 🦎蜥蜴 🐍蛇 🐸青蛙 🦕蜥脚龙 🦄独角兽 🐴马|小马|骏马 🦓斑马 🦌鹿|小鹿|驯鹿 🦬野牛 🐮奶牛|牛 🐏绵羊|羊 🐐山羊 🐵猴子|猴 🦍猩猩 🦏犀牛 🦛河马 🦒麒麟鹿 🐫骆驼 🦙羊驼 🐿️松鼠 🦔刺猬 🦘袋鼠 🦇蝙蝠 🐺狼 🦥树懒 🦦水獭 🦫河狸 🦝浣熊 🦉猫头鹰 🦜金刚鹦鹉 🦩火烈鸟 🦢天鹅 🦚孔雀 🦅老鹰|鹰 🕊️鸽子 🦆野鸭 🦤渡渡鸟 🦃火鸡 🪿鹅|大鹅 🪶羽毛 🪹鸟巢
🌞太阳 🌛月亮|月牙 🌍地球|地球仪 🌎地球仪 🌙弯月 🪐土星|行星 🌈彩虹 ☁️云朵|白云|云 ⚡闪电 ❄️雪花 🌊海浪|海洋 ⛄雪娃娃 🏔️雪山 ⛰️山|高山 🗻富士山 🌋火山 🏝️小岛|岛屿 🏖️海滩 🏜️沙漠 🌵多肉 🌴椰子树|棕榈树 🍀四叶草|三叶草 🍁枫叶 🍂树叶 🌾稻穗|麦穗 🪷荷花|莲花 💐花束 🌼雏菊 🌷郁金香花 🎋竹子 🎍竹林
🍌香蕉 🥭芒果 🍋柠檬 🍇葡萄 🍒樱桃 🫐蓝莓 🥝猕猴桃|奇异果 🥥椰子 🥑牛油果 🍅番茄|西红柿 🥕胡萝卜|萝卜 🌽玉米 🍆茄子 🥦西兰花 🥒黄瓜 🥬白菜|生菜 🧅洋葱 🌶️辣椒 🧄大蒜 🥔土豆 🥜花生 🌰栗子 🍞面包|吐司 🥐牛角包|可颂 🥨蝴蝶结面包 🥖法棍 🥞松饼 🥚鸡蛋|蛋 🧀奶酪|芝士 🍗鸡腿 🥩牛排 🌭热狗 🥟饺子|水饺|包子 🍜面条|拉面 🍲火锅 🍢串串 🍣寿司 🍙饭团 🍟薯条 🍤炸虾 🍚米饭 🍿爆米花 🍪饼干 🍫巧克力 🍬糖果 🍭棒棒糖 🍯蜂蜜 🧋奶茶 🍺啤酒 🍷红酒 🥛牛奶 🍹饮料 🍵茶水 🥤可乐
🚲自行车|单车|脚踏车 🛵电动车|摩托车|小电驴 🛴滑板车 🛹滑板 🚜拖拉机 🚑救护车 🚒消防卡车 🚓警用车 🚐小巴 🚚货运车 🚂火车头 🚡缆车 🚠索道 🚦红绿灯|信号灯 🛸不明飞行物 🪂降落伞 🛶独木舟 🛥️快艇 🛟救生圈 ⚓船锚 🎡摩天轮 🎢过山车 🎠旋转木马 🗽自由女神像 🏟️体育场 🏯日本城堡 🏛️博物馆|神庙 ⛪教堂 🛕印度庙 🏕️露营 ⛺帐篷 🛖茅草屋 🗼东京塔 ⛲喷泉 ⛩️鸟居
⚽足球 🏀篮球 🏈橄榄球 🎾网球 🏐排球 ⚾棒球 🎱台球 🏓乒乓球 🏸羽毛球 🏆奖杯 🥇金牌 🎖️奖章 🎸吉他 🎹钢琴|键盘乐器 🎻小提琴 🎷萨克斯 🎺小号 🥁架子鼓|鼓 🎤麦克风|话筒 🎧耳机 📻收音机 🕹️摇杆 🎮游戏手柄|手柄 🎲骰子 🪁风筝 🎈气球 🎀蝴蝶结 🏮灯笼 🪆套娃 🧸玩具熊 🪀悠悠球 🧩拼图 🃏扑克牌 🎯靶心 ♟️国际象棋
🛋️沙发椅 🚪门 🪟窗户|窗 🪞镜子 🪜梯子 🛁浴缸 🚽马桶 🧱砖墙 🔑钥匙 🔒锁头|锁 ⚙️齿轮 🪓斧头 🔨锤子 🔧扳手 ✂️剪刀 🧲磁铁 🛒购物车 🧺篮子 🪣水桶 🧹扫把 🪥牙刷 🧼肥皂 🧻卷纸 🎁包装盒 📦箱子|纸箱 📮邮筒 📭信箱 ✉️信封 ✏️铅笔 🖊️钢笔|笔 📕红书 💡灯泡 🔦手电筒 🕯️蜡烛 🔋电池 💻笔记本电脑 🖥️显示屏 🖨️打印机 🖱️鼠标 ⌨️键盘 💾软盘 📷单反 📡天线|卫星天线 🛰️卫星 🔭望远镜 🔬显微镜 🧪试管 🧬基因 ⏳沙漏 🧭指南针 ⚖️天平 🛎️铃铛 ☂️雨伞|伞 ⌚手表 👓眼镜 🕶️墨镜 👑皇冠|王冠 🎩礼帽|帽子 👒草帽 👗连衣裙|裙子 👕衣服|短袖 👖裤子 🧥外套 🧣围巾 🧤手套 👟鞋子|鞋|球鞋 👠高跟鞋 🎒书包|背包 👜手袋|包包 🧳行李箱 💍戒指 💄口红 🎨调色板 🖼️相框 🛡️盾牌 🪄魔法棒 🎃南瓜|南瓜灯 🧙魔法师 🧚精灵 🧜美人鱼 🐾爪印
`
const glyphs=symbols.trim().split(/\s+/u).map(item=>{
  const [,glyph,rest]=item.match(/^([^\p{Script=Han}]+)(.*)$/u)
  const words=rest.split('|')
  return {title:words[0],words:[...words,glyph],id:'glyph',glyph}
})
const entries=[...subjects,...glyphs].flatMap(subject=>subject.words.map(word=>({subject,word})))
  .sort((a,b)=>b.word.length-a.word.length)
const paintMap={
  '天蓝':colors.sky,'浅蓝':colors.sky,'深蓝':colors.navy,'海蓝':colors.blue,'湖蓝':colors.aqua,
  '深绿':colors.green,'草绿':colors.leaf,'薄荷绿':colors.mint,'金黄':colors.yellow,
  '橘红':colors.coral,'玫红':colors.rose,'粉红':colors.pink,'淡紫':colors.lilac,
  '奶白':colors.snow,'米白':colors.cream,'米黄':colors.cream,'咖啡色':colors.cocoa,
  '红':colors.red,'白':colors.snow,'橘':colors.orange,'橙':colors.orange,'黄':colors.yellow,
  '金':colors.yellow,'绿':colors.green,'紫':colors.purple,'蓝':colors.blue,'粉':colors.pink,
  '棕':colors.wood,'褐':colors.cocoa,'灰':colors.grey,'银':colors.silver,'黑':colors.black,
  red:colors.red,blue:colors.blue,green:colors.green,purple:colors.purple,pink:colors.pink,
  yellow:colors.yellow,white:colors.snow,black:colors.black,grey:colors.grey,brown:colors.wood,orange:colors.orange,
}
const colorKeys=Object.keys(paintMap).sort((a,b)=>b.length-a.length)
const colorRE=new RegExp(colorKeys.join('|'),'gi')
const amount=word=>({'一':1,'两':2,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10})[word]||Number(word)||1

function properties(text,subject) {
  const features={fast:/跑车|赛车|sports|race/.test(text),double:/双层|double/.test(text)}
  let rest=text.replace(/(\d+|[一两二三四五六七八九十])\s*(?:层|层楼|层高)/g,(_,n)=>{
    features.stories=Math.min(7,amount(n));return ''
  })
  const types={roof:'屋顶|房顶|屋檐|尖顶|顶|roof',scarf:'围巾|领巾|scarf',hat:'帽子|帽|hat'}
  for(const [key,part] of Object.entries(types)) {
    const attr=new RegExp('(?:('+colorKeys.join('|')+')(?:色的?|的)?\\s*)?(?:'+part+')')
    const reversed=new RegExp('(?:'+part+')(?:是|用|为|涂成|换成|做成)('+colorKeys.join('|')+')(?:色)?')
    rest=rest.replace(reversed,(_,name)=>{features[key]=paintMap[name];return ''})
    rest=rest.replace(attr,(_,name)=>{
      features[key]=paintMap[name]||(key==='roof'?colors.red:key==='hat'?colors.blue:colors.red)
      return ''
    })
  }
  if(subject.id==='orange') rest=rest.replace(/橙子|橘子|orange/,'')
  if(subject.id==='pyramid') rest=rest.replace('金字塔','')
  if(subject.id==='bear' && /北极熊/.test(text)) features.paint=colors.snow
  if(subject.id==='apple' && /青苹果/.test(text)) features.paint=colors.leaf
  const shades=rest.match(colorRE)||[]
  features.paint=paintMap[shades[0]]||features.paint
  features.trim=paintMap[shades[1]]
  const number=rest.match(/(\d+|[一两二三四五六七八九十])\s*(?:只|个|辆|架|艘|棵|座|幢|栋|朵|台|条|颗|杯|头|盆|把|匹|块|枚|间)/)
  features.count=amount(number?.[1])
  return features
}

export function interpret(phrase) {
  const text=phrase.trim().normalize('NFKC').toLowerCase().replace(/一杯咖啡/g,'咖啡杯')
    .replace(/想象|形象|对象|抽象|印象|具象|现象|卡通形象/g,'')
  if(!text) throw Error('先告诉我想搭什么。')
  if(text.length>120) throw Error('请把描述缩短到 120 个字以内。')
  const matches=[]
  for(let i=0;i<text.length;) {
    const item=entries.find(({word})=>text.startsWith(word,i) &&
      (!/^[a-z]/.test(word)||(!/[a-z]/.test(text[i-1]||'')&&!/[a-z]/.test(text[i+word.length]||''))))
    // In 小猫头鹰, 小 modifies 猫头鹰. Don't split this into 小猫 and 鹰.
    if (item && /^[小大]/.test(item.word) && entries.some(({word})=>
      word.length>=item.word.length && text.startsWith(word,i+1))) { i++;continue }
    if(item) {
      matches.push({...item,pos:i,end:i+item.word.length})
      i+=item.word.length
    } else i++
  }
  const objects=matches.filter(({subject,word,end},i)=>{
    if (word==='orange' && matches[i+1] && !text.slice(end,matches[i+1].pos).trim()) return false
    return !(matches.length>1 && ['围巾','帽子','草帽','礼帽'].includes(word) && subject.glyph)
  })
  if (!objects.length) throw Error('暂时不认识这个物品。可以上传参考图，或从物品库中选择。')
  if (/(?:和|以及|还有|加上|以及一|、)(?:一|两|三|四|五|\d)+(?:辆|只|台|棵|个|架|座|艘|间).+/.test(text.slice(objects.at(-1).end)))
    throw Error('有些物品还不认识，请换个名称或上传参考图。')
  const result=[]
  for(const [i,match] of objects.entries()) {
    const from=objects[i-1]?.end||0
    const to=i===objects.length-1?text.length:match.end
    const options=properties(text.slice(from,to),match.subject)
    if (result.length+options.count>5) throw Error('一次最多拼 5 件物品，请减少数量。')
    for(let j=0;j<options.count;j++) result.push({...match.subject,options})
  }
  return result
}
