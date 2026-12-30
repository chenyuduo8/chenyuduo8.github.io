import music from './data/music.json'
const base=import.meta.env.BASE_URL.replace(/\/$/,'')
export const asset=(name:string)=>base+'/'+name
export const album=music.album
export const tracks=music.tracks
