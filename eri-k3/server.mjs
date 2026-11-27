import http from 'node:http';
const api='https://gqwjzu.cc/ycai-api/lotteryResultRest/getLotteryRecentResult?lotteryCodes=hlv1d&num=10';
let cache=null,pending=null;
async function load(){
 if(cache&&Date.now()-cache.at<9500)return cache.data;
 if(pending)return pending;
 pending=(async()=>{
 const headers={Accept:'application/json, text/plain, */*',lang:'vn',source:'wap'};
 if(process.env.K3_API_TOKEN)headers.token=process.env.K3_API_TOKEN.trim();
 let r;
 try{r=await fetch(api,{headers,redirect:'error',signal:AbortSignal.timeout(12000)});}
 catch(e){console.warn('[WIN GO] upstream network error',e.name,e.cause?.code||'');throw Error(e.name==='TimeoutError'?'API nguồn hết thời gian chờ.':'Không kết nối được API nguồn.');}
 const raw=await r.text();
 console.info('[WIN GO] upstream status=%d bytes=%d type=%s',r.status,Buffer.byteLength(raw),r.headers.get('content-type')||'unknown');
 if(r.status===401||r.status===403)throw Error('API nguồn từ chối xác thực (HTTP '+r.status+').');
 if(!r.ok)throw Error('API nguồn trả HTTP '+r.status+'.');
 if(!raw.trim())throw Error('API nguồn trả phản hồi rỗng (HTTP '+r.status+').');
 let j;try{j=JSON.parse(raw);}catch{throw Error('API nguồn không trả JSON hợp lệ (HTTP '+r.status+').');}
 if(!j||typeof j!=='object')throw Error('API nguồn trả cấu trúc không hợp lệ.');
 if(j.code!=='success'||!Array.isArray(j.data))throw Error('Nguồn không cung cấp kết quả hợp lệ hoặc cần xác thực.');
 const unique=new Map();
 for(const x of j.data){if(x?.lotteryCode!=='hlv1d'||!/^\d{8,20}$/.test(String(x.expect)))continue;
 const n=String(x.result??'').trim();if(!/^[0-9]$/.test(n))continue;
 unique.set(String(x.expect),{expect:String(x.expect),total:Number(n),time:String(x.openTime||'')});}
 const data=[...unique.values()].sort((a,b)=>b.expect.length-a.expect.length||b.expect.localeCompare(a.expect)).slice(0,10);
 if(!data.length)throw Error('Nguồn không có kết quả hợp lệ.');
 cache={at:Date.now(),data};return data;
 })();try{return await pending;}finally{pending=null;}
}
const html=`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>ERI TOOL WIN GO</title><style>
*{box-sizing:border-box}body{margin:0;background:#0a101b;color:#edf3ff;font:15px/1.5 system-ui,-apple-system,sans-serif}main{max-width:660px;margin:auto;padding:24px 16px 48px}h1{font-size:28px;margin:5px 0}h2{font-size:17px;margin:0 0 12px}small,.muted{color:#a7b4c8}.eyebrow{color:#6ee7d8;letter-spacing:2px;font-weight:800;font-size:12px}section{background:#131d2e;border:1px solid #29364b;border-radius:17px;margin-top:14px;padding:16px}#pattern{font-size:34px;font-weight:800}.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.tile{background:#0c1524;border:1px solid #26354a;border-radius:12px;padding:9px 2px;text-align:center}.tile b{display:block;font-size:24px}.tile small{font-size:11px}.pair{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #26354a;padding:10px 0;gap:8px}.pair:last-child{border:0}.forward{color:#65e4af}.reverse{color:#a9baff}.mixed{color:#ffc477}.error{color:#ff929b}.red{color:#ff818c}.green{color:#65e4af}.violet{color:#d5a0ff}.scroll{overflow-x:auto}table{width:100%;border-collapse:collapse;white-space:nowrap;font-size:13px}td,th{text-align:left;padding:9px 5px;border-bottom:1px solid #27364b}footer{font-size:12px;color:#a7b4c8;margin-top:16px}
</style></head><body><main><div class="eyebrow">ERI TOOL / WIN GO</div><h1>Win Go 1 phút</h1><div class="muted">Chỉ xem · Tự cập nhật mỗi 10 giây · V7.0</div>
<section><strong id="status" role="status">Đang kết nối…</strong><p id="message" class="muted">Đang lấy dữ liệu thật.</p><small id="updated">Chưa đồng bộ</small><div id="countdown" class="muted"></div></section>
<section><h2>Quy luật quan sát</h2><div id="pattern">—</div><div id="ratio" class="muted">Cần đủ 4 phiên liên tiếp.</div></section>
<section><h2>4 ván gần nhất <small>(cũ → mới)</small></h2><div id="latest" class="grid"></div></section>
<section><h2>Phân tích 3 cặp</h2><div id="pairs"></div></section>
<section><h2>10 kết quả mới nhất</h2><div class="scroll"><table><thead><tr><th>Phiên</th><th>Số</th><th>Màu</th><th>Nhóm</th><th>Giờ mở</th></tr></thead><tbody id="history"></tbody></table></div></section>
<footer>Thuận: chẵn → To, lẻ → Nhỏ; Nghịch: ngược lại. To = 5–9, Nhỏ = 0–4. Số 0: đỏ + tím; số 5: xanh + tím. Chỉ phân loại kết quả lịch sử, không dự đoán ván tiếp theo. Safari có thể tạm dừng cập nhật khi ở nền.</footer></main><script>
const $=id=>document.getElementById(id),group=n=>n>=5?'TO':'NHỎ';let busy=false,next=0,hasData=false; const color=n=>n===0?'Đỏ + Tím':n===5?'Xanh + Tím':n%2===0?'Đỏ':'Xanh'; const colorClass=n=>n===0||n===5?'violet':n%2===0?'red':'green';
function el(tag,value,cls){const e=document.createElement(tag);if(value!=null)e.textContent=value;if(cls)e.className=cls;return e}
function render(rows){
 $('history').replaceChildren();$('latest').replaceChildren();$('pairs').replaceChildren();
 for(const r of rows){const tr=el('tr');for(const [i,value] of [r.expect,r.total,color(r.total),group(r.total),r.time].entries())tr.append(el('td',value,i===1||i===2?colorClass(r.total):''));$('history').append(tr)}
 const v=rows.slice(0,4).reverse();
 for(const r of v){const tile=el('div',null,'tile');tile.append(el('small',r.expect.slice(-6)),el('b',r.total),el('small',color(r.total),colorClass(r.total)),el('div',group(r.total)));$('latest').append(tile)}
 if(v.length<4){$('pattern').textContent='—';$('pattern').className='';$('ratio').textContent='Chưa đủ 4 phiên.';return}
 let f=0;
 for(let i=1;i<v.length;i++){const a=v[i-1],b=v[i],sum=a.total+b.total,even=sum%2===0,forward=even===(b.total>=5);f+=Number(forward);const pair=el('div',null,'pair');const left=el('div');left.append(el('strong',a.total+' + '+b.total+' = '+sum),el('div',(even?'Chẵn':'Lẻ')+' · Ván sau '+group(b.total),'muted'));pair.append(left,el('strong',forward?'THUẬN':'NGHỊCH',forward?'forward':'reverse'));$('pairs').append(pair)}
 const consecutive=v.every((r,i)=>i===0||BigInt(r.expect)-BigInt(v[i-1].expect)===1n||(r.expect.slice(0,8)!==v[i-1].expect.slice(0,8)&&Date.parse(r.time.replace(' ','T'))-Date.parse(v[i-1].time.replace(' ','T'))===60000));
 $('pattern').textContent=!consecutive?'THIẾU PHIÊN':f===3?'THUẬN':f===0?'NGHỊCH':'LOẠN';$('pattern').className=!consecutive?'mixed':f===3?'forward':f===0?'reverse':'mixed';$('ratio').textContent=consecutive?f+'/3 Thuận · '+(3-f)+'/3 Nghịch':'Không xác nhận được 4 kỳ liên tiếp.';
}
async function sync(){if(busy)return;busy=true;const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);try{
 const r=await fetch('/api/wingo',{cache:'no-store',signal:c.signal});const raw=await r.text();if(!raw.trim())throw Error('Render trả phản hồi rỗng (HTTP '+r.status+').');let j;try{j=JSON.parse(raw)}catch{throw Error('Render không trả JSON (HTTP '+r.status+').')}if(!r.ok||j?.code!=='success')throw Error(j?.message||'HTTP '+r.status);if(!Array.isArray(j.data)||!j.data.length)throw Error('Không có dữ liệu.');
 render(j.data);hasData=true;const stamp=Date.parse(j.data[0].time.replace(' ','T')+'+07:00');const old=Number.isFinite(stamp)&&Date.now()-stamp>180000;
 $('status').textContent=old?'Dữ liệu nguồn đã cũ':'Đã đồng bộ';$('status').className=old?'mixed':'forward';$('message').textContent=j.data.length+' kết quả · Phiên mới nhất '+j.data[0].expect;$('updated').textContent='Lần tải thành công: '+new Date().toLocaleTimeString('vi-VN');
 }catch(e){$('status').textContent=hasData?'Mất kết nối – dữ liệu cũ':'Chưa kết nối được';$('status').className='error';$('message').textContent=(e.name==='AbortError'?'Hết thời gian chờ':e.message)+(hasData?' · Hiển thị lần tải trước.':' · Không có dữ liệu để phân tích.');$('pattern').className='mixed';}finally{clearTimeout(t);busy=false;next=Date.now()+10000;}}
 setInterval(()=>{$('countdown').textContent=busy?'Đang tải…':'Tự cập nhật sau '+Math.max(0,Math.ceil((next-Date.now())/1000))+' giây';if(!busy&&!document.hidden&&Date.now()>=next)sync()},500);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});sync();
</script></body></html>`;
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 const path=new URL(req.url,'http://localhost').pathname;
 if(req.method==='HEAD'){res.writeHead(200);return res.end()} if(req.method!=='GET'){res.writeHead(405);return res.end()}
 if(path==='/health'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('ok')}
 if(path==='/api/wingo'){res.setHeader('Content-Type','application/json; charset=utf-8');try{const data=await load();res.writeHead(200);return res.end(JSON.stringify({code:'success',data}));}catch(e){console.warn('[WIN GO] sync failed:',e.message);res.writeHead(200);return res.end(JSON.stringify({code:'error',message:e.message||'Không thể đồng bộ API nguồn.'}));}}
 if(path==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html)}res.writeHead(404);res.end('Not found');
}).listen(Number(process.env.PORT)||3000,'0.0.0.0');
