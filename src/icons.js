const paths={
 folder:'M2 7V5a1 1 0 0 1 1-1h6l3 3h8a2 2 0 0 1 2 2v1M2 7v12h17l3-9H5l-3 9',
 add:'M2 18V5h7l3 3h9v4M2 18h10m6-4v8m-4-4h8',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0m-2.5 5.5L22 22',
 arrow:'M3 12h17m-6-6 6 6-6 6',
 speaker:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
 close:'M5 5l14 14m0-14L5 19',
 book:'M4 3h15v18H4zM8 3v18m-6-5h4M2 8h4m5 1h5m-5 4h3',
 moon:'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z',
 talk:'M3 4h18v13H9l-6 4V4Zm5 5h8m-8 4h5',
 pair:'M11 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M1 20q0-6 6.5-6t6.5 6m1-15a3.5 3.5 0 0 1 0 7m2 2q6 0 6 6',
 scale:'M12 2v19M6 21h12M3 6l18-1M5 6l-4 9h8zm14-1-4 9h8z',
 pin:'M19 10q0 5-7 12-7-7-7-12a7 7 0 1 1 14 0m-5 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 play:'M6 4v16l13-8Z'
}
export const icon=k=>k?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>':''
export function texture(){
 const c=document.createElement('canvas'),s=c.getContext('2d')
 c.width=320;c.height=320
 for(let [name,n] of [['noise',82000],['scuff',7900]]){
  s.clearRect(0,0,320,320)
  for(let i=0;i<n;i++){
   s.fillStyle=name==='noise'?'rgba(246,227,201,'+Math.random()+')':'rgba(24,22,17,'+Math.random()*.77+')'
   s.fillRect(Math.random()*320,Math.random()*320,.4+Math.random()**3*1.6,.4+Math.random()**4*1.7)
  }
  document.documentElement.style.setProperty('--'+name,'url('+c.toDataURL()+')')
 }
}
