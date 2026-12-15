const sources={
  "a": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_061436_77e1a13d-60a0-4746-bf7b-53b2365609f5.png&w=900&q=85",
  "b": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_061435_8a1828bc-a149-44ea-80fd-c4c33eef7407.png&w=900&q=85",
  "c": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_061433_df51e37b-d8b8-40b1-9830-01ea6c20c83d.png&w=900&q=85",
  "sky": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_061434_a222c9d2-715b-44b7-873f-0548d1624211.png&w=2400&q=85",
  "film": "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261118_065029_a6ae2ebb-cd79-41fd-ae60-6b66fdda04ee.mp4",
  "cam": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_061547_10365665-40d3-4390-944f-7bcb10dc6d4a.png&w=1400&q=85",
  "art": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_061547_979f8673-f904-4102-90a0-6458bce33bc8.png&w=1200&q=85",
  "chip": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_061433_df51e37b-d8b8-40b1-9830-01ea6c20c83d.png&w=300&q=85",
  "small": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_061547_979f8673-f904-4102-90a0-6458bce33bc8.png&w=700&q=85"
};
export default async function tide(req,res){
 const key=req.query.media;
 if(typeof key!=='string'||!Object.hasOwn(sources,key))return res.status(404).end();
 const headers={};
 if(key==='film'&&/^bytes=\d+-\d*$/.test(req.headers.range||''))headers.Range=req.headers.range;
 const source=await fetch(sources[key],{headers,signal:AbortSignal.timeout(18000)});
 if(!source.ok)return res.status(502).end();
 res.statusCode=source.status;
 res.setHeader('Content-Type',key==='film'?'video/mp4':'image/webp');
 res.setHeader('Cache-Control','private, max-age=3600');
 for(const k of ['accept-ranges','content-range'])if(source.headers.has(k))res.setHeader(k,source.headers.get(k));
 for await(const chunk of source.body)res.write(chunk);
 res.end();
}
