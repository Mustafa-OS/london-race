export function loadError(error:unknown,retry:()=>void){
 const box=document.querySelector('#load')!
 box.textContent='Could not load Westminster Bridge. '+String(error)
 const button=document.createElement('button')
 button.textContent='Retry'
 button.onclick=()=>{box.textContent='Loading…';retry()}
 box.append(button)
}
