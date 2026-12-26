"use client"
import {useState} from 'react'
function SearchIcon(props: React.SVGProps<SVGSVGElement>){
 return <svg width="20" height="20" {...props}><circle cx="8" cy="8" r="6" stroke="black" fill="none"/><path d="M12 12L19 19" stroke="black"/></svg>
}
export default function Sample(){
 const [open,setOpen]=useState(false)
 const handleSearch=()=>setOpen(true)
 return <main><h1>Sample toolbar</h1>
  <button onClick={handleSearch}><SearchIcon /></button>
  <button></button>
  <button aria-label="Close">×</button>
  <button>Save</button>
  <button><span style={{position:'absolute',clipPath:'inset(50%)'}}>Menu</span>☰</button>
  <button onClick={()=>setOpen(!open)}>{open?'Collapse':'Expand'}</button>
  <button aria-label=" " />
  <span id="help">Help</span><button aria-labelledby="help"/>
 </main>
}
