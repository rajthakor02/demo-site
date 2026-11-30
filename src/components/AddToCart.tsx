"use client";
import { useState } from "react";
export default function AddToCart({ productId, available, discontinued }: { productId: string; available: number; discontinued: boolean }) {
  const [qty,setQty]=useState(1); const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  async function add(){setBusy(true);setMessage("");try{const r=await fetch("/api/cart",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({productId,quantity:qty})});const d=await r.json();if(!r.ok)throw new Error(d.error?.message||"Could not add item");setMessage("Added to your demo cart.");}catch(e){setMessage(e instanceof Error?e.message:"Could not add item");}finally{setBusy(false)}}
  return <div className="add-cart"><div className="quantity-control"><button aria-label="Decrease quantity" onClick={()=>setQty(Math.max(1,qty-1))}>−</button><span>{qty}</span><button aria-label="Increase quantity" onClick={()=>setQty(Math.min(Math.min(99,available||1),qty+1))}>+</button></div><button className="button button-dark" disabled={busy||!available||discontinued} onClick={add}>{discontinued?"Discontinued":available?"Add to cart":"Out of stock"}</button>{message&&<div className="inline-message">{message}</div>}</div>;
}
