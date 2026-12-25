export {asset,tracks} from './music'
export const sections = {
  '':['首页','Home'], journal:['手记','Journal'], gallery:['影集','Gallery'],
  books:['书架','Books'], music:['音乐','Music'], about:['关于','About'], contact:['联系我','Contact']
}
export const categories={
  essay:['随笔','Essays'], reading:['读书笔记','Reading'], travel:['旅行','Travel'],
  ideas:['知识管理','Knowledge'], life:['生活','Life']
}
export const books=[
  {title:['瓦尔登湖','Walden'], author:['亨利·戴维·梭罗','Henry David Thoreau'], year:1854,color:'#314a3a',slug:'walden',
   note:['试着在同一扇窗前坐上四季。池水结冰、融化，书中的时间也有了形状。','Spend a year at the same window. The pond freezes and thaws, and time takes on a visible shape.']},
  {title:['看不见的城市','Invisible Cities'],author:['伊塔洛·卡尔维诺','Italo Calvino'],year:1972,color:'#84442f',slug:'sea',
   note:['每一座想象中的城，都像是记忆里某条街道的另一种可能。','Each imagined city is another life that a street from memory might have lived.']},
  {title:['枕草子','The Pillow Book'],author:['清少纳言','Sei Shōnagon'],year:'c. 1000',color:'#445570',slug:'bicycle',
   note:['如果给今天列一张清单，哪些细小的事值得写在上面？','If you made a list of today’s tiny pleasures, what would make the cut?']},
  {title:['沉思录','Meditations'],author:['马可·奥勒留','Marcus Aurelius'],year:'c. 180',color:'#574237',slug:'garden',
   note:['写给自己的只言片语，经过很长的年月，成了陌生人手里的书。','A few words addressed to oneself, carried across centuries into the hands of strangers.']}
]
export const pictures=[
  ['sea','松枝间的海','Beyond the pines'],['hills','托斯卡纳的风','A Tuscan breeze'],
  ['street','京都的午后','An afternoon in Kyoto'],['book','窗边一页','A page by the window']
]
interface Entry {frontmatter:{date:string;kind:keyof typeof categories;image:string;title:string;related?:string;sample?:boolean}; Content:any}
const files=import.meta.glob<Entry>('./posts/*.md',{eager:true})
export function posts(lang:string){
 return Object.entries(files).filter(([key])=>key.endsWith('.'+lang+'.md')).map(([key,m])=>({
   ...m.frontmatter,Content:m.Content,slug:key.split('/').pop()!.split('.')[0]
 })).sort((a,b)=>b.date.localeCompare(a.date))
}
