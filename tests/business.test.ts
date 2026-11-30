import test from "node:test";
import assert from "node:assert/strict";
import { calculateTotal, canOrder, productNeedsCertification } from "../src/lib/catalog";
import { checkoutInput, productInput } from "../src/lib/validation";

test("cart pricing rounds to cents",()=>{assert.equal(calculateTotal([{unitPrice:12.5,quantity:2},{unitPrice:0.1,quantity:3}]),25.3)});
test("stock and discontinued products are never orderable",()=>{assert.equal(canOrder({status:"active",stock:3},3),true);assert.equal(canOrder({status:"active",stock:3},4),false);assert.equal(canOrder({status:"discontinued",stock:30},1),false);assert.equal(canOrder({status:"active",stock:2},100),false)});
test("missing required certification is explicitly flagged",()=>{assert.equal(productNeedsCertification({requiresCertification:true,certifications:[]}),true);assert.equal(productNeedsCertification({requiresCertification:true,certifications:["EN 361"]}),false)});
test("malformed imported product is rejected with field issues",()=>{const result=productInput.safeParse({sku:"",price:-2,stock:1});assert.equal(result.success,false)});
test("checkout rejects invalid email, postal code, and absent required address",()=>{const base={email:"not-email",firstName:"A",lastName:"B",phone:"1234567",address1:"1 Main St",city:"Town",region:"CA",postalCode:"?",country:"US",mockPaymentConfirmed:true};assert.equal(checkoutInput.safeParse(base).success,false);assert.equal(checkoutInput.safeParse({...base,email:"a@example.com",postalCode:"90210"}).success,true);assert.equal(checkoutInput.safeParse({...base,email:"a@example.com",postalCode:"90210",address1:""}).success,false)});
