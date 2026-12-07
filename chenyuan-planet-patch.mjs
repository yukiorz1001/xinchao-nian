// 12-08 梦境星球 + 此刻页星环再放大。用法：node chenyuan-planet-patch.mjs /repo（要在 chenyuan-now-patch 之后跑）
import fs from 'node:fs';
import path from 'node:path';
const repo = process.argv[2] || '/repo';
const DRM = path.join(repo, 'xinchao/src/home/dreams.html');
const IDX = path.join(repo, 'xinchao/src/home/index.html');
const TAG = '.bak-1208p';
const d0 = fs.readFileSync(DRM, 'utf8'), i0 = fs.readFileSync(IDX, 'utf8');
fs.writeFileSync(DRM + TAG, d0); fs.writeFileSync(IDX + TAG, i0);
function back(m) { fs.writeFileSync(DRM, d0); fs.writeFileSync(IDX, i0); console.log('没过：' + m + '\n已经换回原来的文件。把这几行拍给沉渊。'); process.exit(1); }
function all(t, a, b, name) { if (!t.includes(a)) back('找不到：' + name); return t.split(a).join(b); }

let d = d0;
if (d.includes('W*.12*zoom')) console.log('梦境星球已经改过，跳过');
else {
  const R = [
    ['S=W*.17*zoom', 'S=W*.12*zoom', '球体大小'],
    ['const RINGS=[[1.42,.30],[1.66,.14],[1.98,.22],[2.32,.12]];', 'const RINGS=[[1.9,.30],[2.5,.14],[3.1,.22],[3.8,.12]];', '星环'],
    ['r===1.42?1.2:1', 'r===1.9?1.2:1', '星环线宽'],
    ['r===1.66||r===2.32', 'r===2.5||r===3.8', '虚线环'],
    ['r:1.36+u*1.1', 'r:1.8+u*2.1', '星尘'],
    ['r:1.5+.78*((i*.618034+.15)%1)', 'r:2.1+1.6*((i*.618034+.15)%1)', '梦星位置'],
    ['180,208,255', '200,182,255', '星环颜色'],
    ['rgba(120,178,255,.46)', 'rgba(172,140,255,.46)', '外晕1'],
    ['rgba(95,150,255,.22)', 'rgba(150,116,240,.22)', '外晕2'],
    ['rgba(80,130,240,.08)', 'rgba(130,100,230,.08)', '外晕3'],
    ['rgba(70,120,255,0)', 'rgba(120,90,230,0)', '外晕4'],
    ['rgba(238,246,255,1)', 'rgba(250,242,255,1)', '球心'],
    ['rgba(150,196,255,.97)', 'rgba(198,168,255,.97)', '球面1'],
    ['rgba(72,126,232,.96)', 'rgba(130,90,222,.96)', '球面2'],
    ['rgba(34,66,160,1)', 'rgba(68,38,142,1)', '球边'],
    ['rgba(120,180,255,.95)', 'rgba(176,140,255,.95)', '发光'],
    ['rgba(170,210,255,0)', 'rgba(196,170,255,0)', '光圈'],
    ['rgba(175,212,255,.34)', 'rgba(200,175,255,.34)', '光圈中'],
    ['185,212,255', '206,190,255', '梦星颜色'],
    ['#a9cbff', '#cbb4ff', '月历光点'],
    ['rgba(100,140,230,.28)', 'rgba(140,110,230,.28)', '月历选中'],
  ];
  for (const [a, b, n] of R) d = all(d, a, b, n);
  fs.writeFileSync(DRM, d);
}

let i = i0;
if (i.includes('[[120,46],[165,63],[222,88]]')) console.log('此刻页星环已经放大过，跳过');
else if (!i.includes('const RINGS=[[108,40],[142,54],[188,74]];')) back('此刻页补丁还没打，先跑 chenyuan-now-patch.mjs');
else {
  i = all(i, 'const RINGS=[[108,40],[142,54],[188,74]];', 'const RINGS=[[120,46],[165,63],[222,88]];', '此刻页星环');
  i = all(i, "'-80 -5 520 265'", "'-120 -30 600 315'", '此刻页画布');
  i = all(i, '{x:-80,y:-5,width:520,height:265,', '{x:-120,y:-30,width:600,height:315,', '此刻页底板');
  fs.writeFileSync(IDX, i);
}

try {
  for (const [f, k] of [[DRM, 'W*.12*zoom'], [IDX, '[[120,46],[165,63],[222,88]]']]) {
    const h = fs.readFileSync(f, 'utf8');
    new Function(h.slice(h.lastIndexOf('<script>') + 8, h.lastIndexOf('</script>')));
    if (!h.includes(k)) back(path.basename(f) + ' 没改上');
  }
  console.log('  ✓ 梦境星球：紫色、球缩小、星环放大，脚本语法通过');
  console.log('  ✓ 此刻页：三圈星环再放大，脚本语法通过');
} catch (e) { back('自检出错 ' + e.message); }
console.log('全部改好，自检通过。备份在 *' + TAG);
