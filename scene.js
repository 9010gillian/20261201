// 宣告全域變數儲存 3D 場景物件
let scene;
// 宣告陣列儲存所有需要動態移動的路人、腳踏車騎士與玩家角色
let travelers = [];
// 宣告陣列儲存盪鞦韆的擺盪組件
let swings = [];
// 宣告陣列儲存走過橋後出現在地上的紅色圈圈
let redCircles = [];
// 宣告變數儲存新增的玩家角色物件
let playerCharacter = null;
// 宣告回呼函式，當角色踩到紅色圈圈時通知 sketch.js 開啟問答題
let onCircleSteppedCallback = null;
// 宣告玩家角色起始座標（中央平台橘樹與綠樹椅子前方），確保此處不生成紅圈圈
const PLAYER_START_POS = new THREE.Vector3(3.2, 1.2, 3.4);

// 初始化整體 3D 場景的函式
function initScene(onStepCircle) {
  // 儲存踩到紅色圈圈的回呼函式
  onCircleSteppedCallback = onStepCircle || null;

  // 建立一個新的 Three.js 場景
  scene = new THREE.Scene();
  // 設定場景的背景顏色為柔和的深藍天空色
  scene.background = new THREE.Color(0x93c5fd);
  // 加入指數霧效，讓遠處深藍色海面與背景自然融合
  scene.fog = new THREE.FogExp2(0x93c5fd, 0.007);

  // 清空動態陣列避免重複初始化時殘留舊物件
  travelers = [];
  // 清空盪鞦韆陣列
  swings = [];
  // 清空紅色圈圈陣列
  redCircles = [];
  // 重置玩家角色參考
  playerCharacter = null;

  // 呼叫函式建立場景中的環境光與太陽光陰影
  setupLights();
  // 呼叫函式建立深藍色海面
  createWater();
  // 呼叫函式建立 3 塊深綠色地面與黃黑斜條紋側邊的方形平台
  createPlatforms();
  // 呼叫函式建立連接平台的黃色欄杆橋樑
  createBridges();
  // 呼叫函式在平台上放置低多邊形的樹、長椅、雙人盪鞦韆與新式路燈
  populateProps();
}

// 設定光源與柔和陰影的函式
function setupLights() {
  // 建立半球光，模擬天空光與深海反光，提供基礎柔和照明
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e40af, 0.72);
  // 設定半球光的位置在正上方
  hemiLight.position.set(0, 50, 0);
  // 將半球光加入場景中
  scene.add(hemiLight);

  // 建立平行光模擬太陽光，用於投射陰影
  const dirLight = new THREE.DirectionalLight(0xfff5e4, 0.85);
  // 設定平行光從右上方斜向照射
  dirLight.position.set(35, 55, 30);
  // 開啟平行光的陰影投射功能
  dirLight.castShadow = true;
  // 設定陰影貼圖的解析度寬度為 2048 以獲得細膩陰影
  dirLight.shadow.mapSize.width = 2048;
  // 設定陰影貼圖的解析度高度為 2048
  dirLight.shadow.mapSize.height = 2048;
  // 設定陰影相機的左邊界範圍
  dirLight.shadow.camera.left = -45;
  // 設定陰影相機的右邊界範圍
  dirLight.shadow.camera.right = 45;
  // 設定陰影相機的上邊界範圍
  dirLight.shadow.camera.top = 45;
  // 設定陰影相機的下邊界範圍
  dirLight.shadow.camera.bottom = -45;
  // 設定陰影相機的近裁切面
  dirLight.shadow.camera.near = 1;
  // 設定陰影相機的遠裁切面
  dirLight.shadow.camera.far = 150;
  // 微調陰影偏移量，防止表面出現陰影條紋瑕疵
  dirLight.shadow.bias = -0.0005;
  // 將平行光加入場景中
  scene.add(dirLight);
}

// 建立深藍色海面的函式
function createWater() {
  // 建立一個巨大的平面幾何體作為海面
  const waterGeo = new THREE.PlaneGeometry(400, 400);
  // 建立標準網格材質，設定為深藍色
  const waterMat = new THREE.MeshStandardMaterial({
    // 設定海洋顏色為深藍色
    color: 0x1d4ed8,
    // 設定粗糙度讓海面有柔和光澤
    roughness: 0.3,
    // 設定金屬度
    metalness: 0.12
  });
  // 結合幾何體與材質建立海面網格
  const water = new THREE.Mesh(waterGeo, waterMat);
  // 將平面繞 X 軸旋轉 -90 度使其水平躺平
  water.rotation.x = -Math.PI / 2;
  // 設定海面高度位於 Y = 0
  water.position.y = 0;
  // 讓海面可以接收上方物件投射的陰影
  water.receiveShadow = true;
  // 將海面加入場景中
  scene.add(water);
}

// 動態產生黃黑斜條紋紋理貼圖的函式
function createHazardTexture() {
  // 建立一個 HTML5 2D 畫布元素
  const canvas = document.createElement('canvas');
  // 設定畫布寬度為 128 像素
  canvas.width = 128;
  // 設定畫布高度為 128 像素
  canvas.height = 128;
  // 取得 2D 繪圖上下文
  const ctx = canvas.getContext('2d');

  // 設定底色為鮮豔黃色
  ctx.fillStyle = '#facc15';
  // 將整張畫布填滿黃色
  ctx.fillRect(0, 0, 128, 128);

  // 設定斜條紋顏色為深炭黑色
  ctx.fillStyle = '#1e293b';
  // 使用迴圈繪製多條 45 度傾斜的黑色條紋
  for (let i = -128; i < 256; i += 32) {
    // 開始繪製新路徑
    ctx.beginPath();
    // 移動到條紋左上起點
    ctx.moveTo(i, 0);
    // 畫線到條紋右上點
    ctx.lineTo(i + 16, 0);
    // 畫線到條紋右下點
    ctx.lineTo(i - 48, 128);
    // 畫線到條紋左下點
    ctx.lineTo(i - 64, 128);
    // 封閉路徑
    ctx.closePath();
    // 填滿黑色
    ctx.fill();
  }

  // 將 2D 畫布轉換為 Three.js 紋理物件
  const texture = new THREE.CanvasTexture(canvas);
  // 設定水平方向紋理重複包裹模式
  texture.wrapS = THREE.RepeatWrapping;
  // 設定垂直方向紋理重複包裹模式
  texture.wrapT = THREE.RepeatWrapping;
  // 設定水平方向重複次數以維持斜條紋比例
  texture.repeat.set(8, 1);
  // 回傳製作完成的紋理
  return texture;
}

// 建立 3 塊方形漂浮平台的函式
function createPlatforms() {
  // 取得黃黑斜條紋紋理貼圖
  const stripeTex = createHazardTexture();

  // 定義 3 塊平台的中心座標與寬深尺寸
  const platformConfigs = [
    // 左側主平台配置
    { x: -18, z: 0, w: 18, d: 18 },
    // 中央平台配置
    { x: 4, z: 0, w: 16, d: 16 },
    // 右側平台配置
    { x: 24, z: -6, w: 14, d: 16 }
  ];

  // 建立平台頂部地面材質（深綠色）
  const topMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
  // 建立平台底部材質（深灰色）
  const bottomMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  // 建立平台側面材質（套用黃黑斜條紋貼圖）
  const sideMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.6 });

  // 依照方塊 6 個面的順序組合材質陣列：[右, 左, 上, 下, 前, 後]
  const boxMaterials = [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat];

  // 走訪每一塊平台設定並建立 3D 模型
  platformConfigs.forEach(cfg => {
    // 設定平台厚度為 1.6 單位
    const height = 1.6;
    // 建立方塊幾何體
    const geo = new THREE.BoxGeometry(cfg.w, height, cfg.d);
    // 結合幾何體與多面材質建立平台網格
    const platform = new THREE.Mesh(geo, boxMaterials);
    // 設定平台位置，使其半浮於海面上（頂面高度為 Y = 1.2）
    platform.position.set(cfg.x, 0.4, cfg.z);
    // 開啟平台投射陰影到海面的功能
    platform.castShadow = true;
    // 開啟平台接收上方物件陰影的功能
    platform.receiveShadow = true;
    // 將平台加入場景中
    scene.add(platform);
  });
}

// 建立連接平台的黃色欄杆橋樑函式
function createBridges() {
  // 呼叫單座橋樑建立函式：連接左平台 (x=-9) 到中平台 (x=-4)
  buildSingleBridge(-9, 0, -4, 0, 3.6);
  // 呼叫單座橋樑建立函式：連接中平台 (x=12, z=-3) 到右平台 (x=17, z=-3)
  buildSingleBridge(12, -3, 17, -3, 3.6);
}

// 建立單座橋樑（含木質橋面與黃色欄杆）的輔助函式
function buildSingleBridge(x1, z1, x2, z2, width) {
  // 建立一個群組來容納整座橋樑的零件
  const bridgeGroup = new THREE.Group();
  // 計算橋樑在 X 軸的長度
  const length = Math.abs(x2 - x1);
  // 計算橋樑中心的 X 座標
  const midX = (x1 + x2) / 2;
  // 計算橋樑中心的 Z 座標
  const midZ = (z1 + z2) / 2;

  // 建立橋面淺木色材質
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.7 });
  // 建立橋面方塊幾何體
  const deckGeo = new THREE.BoxGeometry(length + 0.4, 0.3, width);
  // 建立橋面網格
  const deck = new THREE.Mesh(deckGeo, deckMat);
  // 設定橋面高度與平台頂面齊平 (Y = 1.15)
  deck.position.set(midX, 1.15, midZ);
  // 開啟橋面投射陰影
  deck.castShadow = true;
  // 開啟橋面接收陰影
  deck.receiveShadow = true;
  // 將橋面加入橋樑群組
  bridgeGroup.add(deck);

  // 建立欄杆亮黃色材質
  const railMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  // 定義前後兩側欄杆的 Z 軸偏移位置
  const zOffsets = [-width / 2 + 0.15, width / 2 - 0.15];

  // 分別為前後兩側建立欄杆
  zOffsets.forEach(zOff => {
    // 建立上方橫向扶手幾何體
    const topBarGeo = new THREE.BoxGeometry(length + 0.2, 0.15, 0.15);
    // 建立上方橫向扶手網格
    const topBar = new THREE.Mesh(topBarGeo, railMat);
    // 設定扶手高度在橋面上方 1.1 單位
    topBar.position.set(midX, 2.3, midZ + zOff);
    // 開啟扶手投射陰影
    topBar.castShadow = true;
    // 將扶手加入橋樑群組
    bridgeGroup.add(topBar);

    // 建立中層橫桿幾何體
    const midBarGeo = new THREE.BoxGeometry(length + 0.2, 0.1, 0.1);
    // 建立中層橫桿網格
    const midBar = new THREE.Mesh(midBarGeo, railMat);
    // 設定中層橫桿高度
    midBar.position.set(midX, 1.75, midZ + zOff);
    // 開啟中層橫桿投射陰影
    midBar.castShadow = true;
    // 將中層橫桿加入橋樑群組
    bridgeGroup.add(midBar);

    // 計算需要放置的垂直欄杆柱數量
    const postCount = 4;
    // 使用迴圈建立垂直立柱
    for (let i = 0; i < postCount; i++) {
      // 計算每根柱子的 X 座標
      const px = x1 + (length / (postCount - 1)) * i;
      // 建立圓柱幾何體作為欄杆柱
      const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8);
      // 建立欄杆柱網格
      const post = new THREE.Mesh(postGeo, railMat);
      // 設定柱子位置
      post.position.set(px, 1.75, midZ + zOff);
      // 開啟柱子投射陰影
      post.castShadow = true;
      // 將柱子加入橋樑群組
      bridgeGroup.add(post);
    }
  });

  // 將整座橋樑群組加入場景中
  scene.add(bridgeGroup);
}

// 建立低多邊形樹木的函式（圓柱樹幹 + 三顆大小不同的綠色或橘色多面體球）
function createLowPolyTree(x, z, isOrange) {
  // 建立樹木群組
  const tree = new THREE.Group();

  // 建立樹幹棕色材質
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  // 建立圓柱體樹幹幾何體（上細下粗，8邊形低多邊形風格）
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 2.2, 8);
  // 建立樹幹網格
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  // 設定樹幹中心高度（站在 Y = 1.2 的平台上）
  trunk.position.y = 2.3;
  // 開啟樹幹投射陰影
  trunk.castShadow = true;
  // 開啟樹幹接收陰影
  trunk.receiveShadow = true;
  // 將樹幹加入樹木群組
  tree.add(trunk);

  // 依據參數決定樹冠顏色：橘色系或深墨綠色系（與深綠草地形成層次對比）
  const leafColors = isOrange
    ? [0xf97316, 0xfb923c, 0xea580c] // 三種層次的秋日橘色
    : [0x166534, 0x14532d, 0x052e16]; // 三種層次的深墨綠色

  // 定義三顆大小不同、位置錯落的多面體樹冠參數
  const canopyConfigs = [
    // 第一顆：底部較大的多面體球
    { r: 1.35, dx: 0, dy: 3.6, dz: 0, color: leafColors[0] },
    // 第二顆：中層中等大小的多面體球（略微向左上偏移）
    { r: 1.05, dx: -0.55, dy: 4.3, dz: 0.35, color: leafColors[1] },
    // 第三顆：頂部較小的多面體球（略微向右下偏移）
    { r: 0.85, dx: 0.5, dy: 4.6, dz: -0.3, color: leafColors[2] }
  ];

  // 走訪三顆樹冠設定並建立二十面體（Icosahedron）低多邊形球
  canopyConfigs.forEach(cfg => {
    // 建立二十面體幾何體，細分度設為 0 呈現銳利低多邊形切面
    const geo = new THREE.IcosahedronGeometry(cfg.r, 0);
    // 建立平面著色（flatShading）材質突顯多面體稜角
    const mat = new THREE.MeshStandardMaterial({
      // 設定樹葉顏色
      color: cfg.color,
      // 設定粗糙度
      roughness: 0.75,
      // 啟用平面著色強化低多邊形視覺效果
      flatShading: true
    });
    // 建立樹冠球網格
    const sphere = new THREE.Mesh(geo, mat);
    // 設定樹冠球的相對位置
    sphere.position.set(cfg.dx, cfg.dy, cfg.dz);
    // 隨機微調旋轉角度讓每棵樹造型更自然
    sphere.rotation.set(Math.random(), Math.random(), Math.random());
    // 開啟樹冠投射陰影
    sphere.castShadow = true;
    // 開啟樹冠接收陰影
    sphere.receiveShadow = true;
    // 將樹冠球加入樹木群組
    tree.add(sphere);
  });

  // 設定整棵樹在平台上的 X 與 Z 世界座標
  tree.position.set(x, 0, z);
  // 將樹木加入場景中
  scene.add(tree);
}

// 使用多條有空格的長方形木條與圓柱椅腳拼出低多邊形長椅的函式
function createBench(x, z, rotY) {
  // 建立長椅群組
  const bench = new THREE.Group();
  // 建立木頭椅條材質
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
  // 建立深鐵灰椅腳與橫撐材質
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });

  // 建立 3 條平行長方形作為座椅（彼此之間留有空格）
  const seatSlatsZ = [-0.24, 0, 0.24];
  // 走訪每條座椅長方形
  seatSlatsZ.forEach(zPos => {
    // 建立單條長方形坐板幾何體
    const slatGeo = new THREE.BoxGeometry(2.2, 0.08, 0.16);
    // 建立坐板網格
    const slat = new THREE.Mesh(slatGeo, woodMat);
    // 設定坐板位置
    slat.position.set(0, 1.76, zPos);
    // 開啟投射陰影
    slat.castShadow = true;
    // 開啟接收陰影
    slat.receiveShadow = true;
    // 加入長椅群組
    bench.add(slat);
  });

  // 建立 3 條平行長方形作為椅背（彼此之間留有空格）
  const backSlatsY = [1.95, 2.18, 2.41];
  // 走訪每條椅背長方形
  backSlatsY.forEach(yPos => {
    // 建立單條長方形椅背板幾何體
    const backGeo = new THREE.BoxGeometry(2.2, 0.14, 0.07);
    // 建立椅背板網格
    const backSlat = new THREE.Mesh(backGeo, woodMat);
    // 設定椅背板位置與微傾角度
    backSlat.position.set(0, yPos, -0.34);
    // 微向後傾斜增加舒適感
    backSlat.rotation.x = -0.15;
    // 開啟投射陰影
    backSlat.castShadow = true;
    // 開啟接收陰影
    backSlat.receiveShadow = true;
    // 加入長椅群組
    bench.add(backSlat);
  });

  // 定義四根椅腳的相對 X 與 Z 座標
  const legPositions = [
    [-0.9, 0.24], [0.9, 0.24], [-0.9, -0.24], [0.9, -0.24]
  ];
  // 走訪四個位置建立圓柱椅腳
  legPositions.forEach(pos => {
    // 建立細圓柱幾何體作為椅腳
    const legGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.56, 6);
    // 建立椅腳網格
    const leg = new THREE.Mesh(legGeo, metalMat);
    // 設定椅腳位置（從平台 Y=1.2 支撐到座椅下方）
    leg.position.set(pos[0], 1.48, pos[1]);
    // 開啟椅腳投射陰影
    leg.castShadow = true;
    // 將椅腳加入長椅群組
    bench.add(leg);
  });

  // 設定長椅的世界座標
  bench.position.set(x, 0, z);
  // 設定長椅的水平朝向角度
  bench.rotation.y = rotY;
  // 將長椅加入場景中
  scene.add(bench);
}

// 建立連在一起的雙人盪鞦韆函式（座椅為深橘色，位於綠樹旁）
function createTwinSwing(x, z, rotY) {
  // 建立盪鞦韆總群組
  const swingSet = new THREE.Group();
  // 建立支架深灰金屬材質
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  // 建立吊鍊銀灰材質
  const chainMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4 });
  // 建立深橘色座椅材質
  const orangeSeatMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.65 });

  // 定義頂部橫樑高度
  const topY = 4.5;
  // 定義左右兩側 A 字支架的 X 座標
  const sideXList = [-1.6, 1.6];

  // 建立左右兩組圓柱 A 字支架
  sideXList.forEach(sx => {
    // 建立前斜柱圓柱幾何體
    const legGeo = new THREE.CylinderGeometry(0.07, 0.08, 3.6, 8);
    // 建立前斜柱網格
    const frontLeg = new THREE.Mesh(legGeo, frameMat);
    // 設定前斜柱位置與傾斜角
    frontLeg.position.set(sx, 2.85, 0.75);
    // 向前傾斜形成 A 字型
    frontLeg.rotation.x = -0.38;
    // 開啟投射陰影
    frontLeg.castShadow = true;
    // 加入盪鞦韆群組
    swingSet.add(frontLeg);

    // 建立後斜柱網格
    const backLeg = new THREE.Mesh(legGeo, frameMat);
    // 設定後斜柱位置與傾斜角
    backLeg.position.set(sx, 2.85, -0.75);
    // 向後傾斜形成 A 字型
    backLeg.rotation.x = 0.38;
    // 開啟投射陰影
    backLeg.castShadow = true;
    // 加入盪鞦韆群組
    swingSet.add(backLeg);
  });

  // 建立連接左右支架的頂部橫樑圓柱幾何體
  const beamGeo = new THREE.CylinderGeometry(0.09, 0.09, 3.5, 8);
  // 將橫樑旋轉為水平沿 X 軸延伸
  beamGeo.rotateZ(Math.PI / 2);
  // 建立橫樑網格
  const beam = new THREE.Mesh(beamGeo, frameMat);
  // 設定橫樑位置
  beam.position.set(0, topY, 0);
  // 開啟投射陰影
  beam.castShadow = true;
  // 加入盪鞦韆群組
  swingSet.add(beam);

  // 定義兩個相連鞦韆的中心 X 座標（緊鄰相連）
  const seatCentersX = [-0.62, 0.62];

  // 分別建立兩個可擺盪的深橘色鞦韆座椅
  seatCentersX.forEach((cx, idx) => {
    // 建立以橫樑掛點為圓心的擺盪樞軸群組
    const pivot = new THREE.Group();
    // 設定樞軸位置在頂部橫樑上
    pivot.position.set(cx, topY, 0);

    // 建立左右兩條吊鍊圓柱幾何體
    const chainGeo = new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6);
    // 建立左吊鍊網格
    const leftChain = new THREE.Mesh(chainGeo, chainMat);
    // 設定左吊鍊位置
    leftChain.position.set(-0.36, -1.2, 0);
    // 開啟投射陰影
    leftChain.castShadow = true;
    // 加入擺盪樞軸
    pivot.add(leftChain);

    // 建立右吊鍊網格
    const rightChain = new THREE.Mesh(chainGeo, chainMat);
    // 設定右吊鍊位置
    rightChain.position.set(0.36, -1.2, 0);
    // 開啟投射陰影
    rightChain.castShadow = true;
    // 加入擺盪樞軸
    pivot.add(rightChain);

    // 建立深橘色座椅方塊幾何體
    const seatGeo = new THREE.BoxGeometry(0.84, 0.1, 0.44);
    // 建立深橘色座椅網格
    const seat = new THREE.Mesh(seatGeo, orangeSeatMat);
    // 設定座椅位置在吊鍊底部
    seat.position.set(0, -2.4, 0);
    // 開啟投射陰影
    seat.castShadow = true;
    // 開啟接收陰影
    seat.receiveShadow = true;
    // 加入擺盪樞軸
    pivot.add(seat);

    // 將擺盪樞軸加入盪鞦韆總群組
    swingSet.add(pivot);
    // 儲存到 swings 陣列以便在動畫迴圈中擺盪
    swings.push({ pivot, phase: idx * 0.9 });
  });

  // 設定盪鞦韆總群組的世界座標
  swingSet.position.set(x, 0, z);
  // 設定盪鞦韆總群組的水平旋轉角度
  swingSet.rotation.y = rotY;
  // 加入場景中
  scene.add(swingSet);
}

// 建立復古雙燈罩公園造型路燈的函式
function createStreetLamp(x, z) {
  // 建立路燈總群組
  const lamp = new THREE.Group();
  // 建立深墨綠鑄鐵材質
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.3 });
  // 建立銅古色燈罩材質
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.45, metalness: 0.25 });
  // 建立暖黃發光燈芯材質
  const glowMat = new THREE.MeshStandardMaterial({
    // 設定燈芯顏色
    color: 0xfef9c3,
    // 設定暖黃自發光顏色
    emissive: 0xfacc15,
    // 設定發光強度
    emissiveIntensity: 0.9
  });

  // 建立下層寬底座方塊
  const baseLowerGeo = new THREE.BoxGeometry(0.68, 0.22, 0.68);
  // 建立下底座網格
  const baseLower = new THREE.Mesh(baseLowerGeo, ironMat);
  // 設定位置在平台表面上方
  baseLower.position.y = 1.31;
  // 開啟投射陰影
  baseLower.castShadow = true;
  // 加入路燈群組
  lamp.add(baseLower);

  // 建立上層階梯底座圓柱
  const baseUpperGeo = new THREE.CylinderGeometry(0.22, 0.3, 0.35, 10);
  // 建立上底座網格
  const baseUpper = new THREE.Mesh(baseUpperGeo, ironMat);
  // 設定位置
  baseUpper.position.y = 1.58;
  // 開啟投射陰影
  baseUpper.castShadow = true;
  // 加入路燈群組
  lamp.add(baseUpper);

  // 建立主燈柱圓柱幾何體
  const poleGeo = new THREE.CylinderGeometry(0.075, 0.1, 3.35, 10);
  // 建立燈柱網格
  const pole = new THREE.Mesh(poleGeo, ironMat);
  // 設定燈柱中心高度
  pole.position.y = 3.4;
  // 開啟投射陰影
  pole.castShadow = true;
  // 加入路燈群組
  lamp.add(pole);

  // 建立燈柱中央裝飾環球體
  const ringGeo = new THREE.SphereGeometry(0.14, 10, 10);
  // 壓扁成裝飾環盤
  ringGeo.scale(1.1, 0.55, 1.1);
  // 建立裝飾環網格
  const ring = new THREE.Mesh(ringGeo, shadeMat);
  // 設定裝飾環高度
  ring.position.y = 3.2;
  // 加入路燈群組
  lamp.add(ring);

  // 建立左右雙側橫臂與鐘形燈罩
  [-1, 1].forEach(side => {
    // 建立橫向支臂圓柱
    const armGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8);
    // 旋轉為水平延伸
    armGeo.rotateZ(Math.PI / 2);
    // 建立橫臂網格
    const arm = new THREE.Mesh(armGeo, ironMat);
    // 設定橫臂位置
    arm.position.set(side * 0.36, 4.95, 0);
    // 開啟投射陰影
    arm.castShadow = true;
    // 加入路燈群組
    lamp.add(arm);

    // 建立上窄下寬的鐘形燈罩圓錐體
    const shadeGeo = new THREE.ConeGeometry(0.42, 0.36, 12, 1, true);
    // 建立燈罩網格
    const shade = new THREE.Mesh(shadeGeo, shadeMat);
    // 設定燈罩位置在支臂末端下方
    shade.position.set(side * 0.72, 4.78, 0);
    // 開啟投射陰影
    shade.castShadow = true;
    // 加入路燈群組
    lamp.add(shade);

    // 建立燈罩內的發光燈芯球體
    const coreGeo = new THREE.SphereGeometry(0.14, 10, 10);
    // 建立燈芯網格
    const core = new THREE.Mesh(coreGeo, glowMat);
    // 設定燈芯位置
    core.position.set(side * 0.72, 4.66, 0);
    // 加入路燈群組
    lamp.add(core);
  });

  // 建立燈柱頂端尖帽圓錐
  const finialGeo = new THREE.ConeGeometry(0.14, 0.35, 10);
  // 建立頂帽網格
  const finial = new THREE.Mesh(finialGeo, shadeMat);
  // 設定頂帽在燈柱最上方
  finial.position.y = 5.25;
  // 加入路燈群組
  lamp.add(finial);

  // 設定路燈的世界座標
  lamp.position.set(x, 0, z);
  // 將路燈加入場景中
  scene.add(lamp);
}

// 在 3 塊方形平台上配置樹、長椅、雙人盪鞦韆與新式路燈的函式
function populateProps() {
  // --- 左側平台 (中心 x=-18, z=0) 的物件 ---
  // 放置綠色樹（旁邊設有雙人盪鞦韆）
  createLowPolyTree(-23, -5, false);
  // 在綠樹旁放置連在一起的深橘色雙人盪鞦韆
  createTwinSwing(-20.2, -5.5, 0.25);
  // 放置橘色樹
  createLowPolyTree(-22, 5, true);
  // 放置綠色樹
  createLowPolyTree(-13, -6, false);
  // 放置新式雙燈罩路燈
  createStreetLamp(-12, 4.5);

  // --- 中央平台 (中心 x=4, z=0) 的物件 ---
  // 放置橘色樹
  createLowPolyTree(1, -5.5, true);
  // 放置綠色樹
  createLowPolyTree(8, 5, false);
  // 放置座椅與椅背皆有空格長方形木條的長椅
  createBench(4, 5.2, Math.PI);
  // 放置新式雙燈罩路燈
  createStreetLamp(-1.5, -4.5);

  // --- 右側平台 (中心 x=24, z=-6) 的物件 ---
  // 放置綠色樹
  createLowPolyTree(27, -11, false);
  // 放置橘色樹
  createLowPolyTree(26, -1, true);
  // 放置橘色樹
  createLowPolyTree(20, -10.5, true);
  // 放置座椅與椅背皆有空格長方形木條的長椅
  createBench(28, -6, -Math.PI / 2);
  // 放置新式雙燈罩路燈
  createStreetLamp(19, -0.5);
}

// 相容性良好的 2D 圓角矩形路徑輔助函式
function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// 為角色頭頂建立玩家名稱文字 Sprite 標籤的輔助函式
function createNameTagSprite(nameText) {
  // 若名稱為空則給予預設玩家名稱
  const displayName = (nameText && nameText.trim()) ? nameText.trim() : '玩家';
  // 建立 2D 畫布繪製名稱標籤
  const canvas = document.createElement('canvas');
  // 設定畫布寬度
  canvas.width = 320;
  // 設定畫布高度
  canvas.height = 84;
  // 取得 2D 繪圖上下文
  const ctx = canvas.getContext('2d');

  // 繪製圓角底框背景
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  drawRoundedRect(ctx, 16, 12, 288, 58, 18);
  ctx.fill();

  // 繪製亮黃色邊框
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 繪製玩家名稱文字
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayName, 160, 42);

  // 將 2D 畫布轉為 Three.js 紋理
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  // 建立 Sprite 材質
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  // 建立 Sprite 物件
  const sprite = new THREE.Sprite(mat);
  // 設定標籤大小與頭頂上方高度
  sprite.scale.set(1.65, 0.44, 1);
  sprite.position.set(0, 2.38, 0);
  // 回傳名稱標籤 Sprite
  return sprite;
}

// 在地面生成紅色圈圈（僅在走過橋樑且遠離角色起始點時生成）
function spawnRedCircleAt(x, z, circleId) {
  // 確保紅圈圈不會出現在角色起始點附近（安全半徑 5.0 單位）
  if (Math.hypot(x - PLAYER_START_POS.x, z - PLAYER_START_POS.z) < 5.0) return;

  // 若已生成過相同 ID 的紅色圈圈則不重複生成
  const exists = redCircles.some(c => c.id === circleId);
  if (exists) return;

  // 建立紅色圈圈群組
  const circleGroup = new THREE.Group();

  // 建立紅色外圈環狀幾何體
  const ringGeo = new THREE.RingGeometry(0.62, 0.95, 28);
  // 建立鮮紅半透明材質
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92
  });
  // 建立外圈網格
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  // 水平躺平在地面
  ringMesh.rotation.x = -Math.PI / 2;
  // 略高於平台頂面 (Y=1.2) 避免 Z-fighting
  ringMesh.position.y = 1.23;
  // 加入群組
  circleGroup.add(ringMesh);

  // 建立紅色內圈圓盤
  const innerGeo = new THREE.CircleGeometry(0.56, 24);
  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xf87171,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.45
  });
  const innerMesh = new THREE.Mesh(innerGeo, innerMat);
  innerMesh.rotation.x = -Math.PI / 2;
  innerMesh.position.y = 1.225;
  circleGroup.add(innerMesh);

  // 設定紅色圈圈世界座標
  circleGroup.position.set(x, 0, z);
  // 加入場景
  scene.add(circleGroup);

  // 儲存紅色圈圈資料以便偵測踩踏與呼吸縮放動畫
  redCircles.push({
    id: circleId,
    x,
    z,
    mesh: circleGroup,
    ringMesh,
    hasTriggered: false
  });
}

// 為人物頭部建立明顯表情（眼睛、眉毛、腮紅與嘴巴）的輔助函式
function addFacialExpression(head, expressionType) {
  // 建立眼白材質
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  // 建立眼珠與眉毛深黑材質
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  // 建立腮紅粉紅材質
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
  // 建立嘴巴紅色材質
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });

  // 建立眼白球體幾何體
  const eyeWhiteGeo = new THREE.SphereGeometry(0.052, 10, 10);
  // 建立眼珠球體幾何體
  const pupilGeo = new THREE.SphereGeometry(0.032, 8, 8);

  // 建立左右眼
  [-0.1, 0.1].forEach(ex => {
    // 建立眼白網格
    const eyeWhite = new THREE.Mesh(eyeWhiteGeo, whiteMat);
    // 設定眼白在臉部前方
    eyeWhite.position.set(ex, 0.04, 0.255);
    // 加入頭部
    head.add(eyeWhite);

    // 建立黑眼珠網格
    const pupil = new THREE.Mesh(pupilGeo, darkMat);
    // 設定黑眼珠略微突出於眼白前方
    pupil.position.set(ex, 0.04, 0.292);
    // 加入頭部
    head.add(pupil);

    // 建立眉毛圓柱幾何體
    const browGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.085, 6);
    // 旋轉為水平方向
    browGeo.rotateZ(Math.PI / 2);
    // 建立眉毛網格
    const brow = new THREE.Mesh(browGeo, darkMat);
    // 依據表情調整眉毛高低與角度
    brow.position.set(ex, 0.115, 0.265);
    // 若為專注表情則眉毛微向內斜
    brow.rotation.z = expressionType === 'focused' ? (ex < 0 ? -0.2 : 0.2) : (ex < 0 ? 0.15 : -0.15);
    // 加入頭部
    head.add(brow);

    // 建立圓形腮紅幾何體
    const blushGeo = new THREE.SphereGeometry(0.036, 8, 8);
    // 壓扁腮紅使其貼合臉頰
    blushGeo.scale(1.2, 0.7, 0.4);
    // 建立腮紅網格
    const blush = new THREE.Mesh(blushGeo, blushMat);
    // 設定腮紅位置在眼睛下方兩側
    blush.position.set(ex * 1.45, -0.02, 0.255);
    // 加入頭部
    head.add(blush);
  });

  // 依據表情類型建立不同嘴巴造型
  if (expressionType === 'happy') {
    // 開心大笑：半圓形張開笑嘴
    const smileGeo = new THREE.TorusGeometry(0.065, 0.018, 8, 16, Math.PI);
    // 旋轉使弧形朝下變成笑臉
    smileGeo.rotateZ(Math.PI);
    // 建立笑嘴網格
    const smile = new THREE.Mesh(smileGeo, mouthMat);
    // 設定嘴巴位置
    smile.position.set(0, -0.065, 0.275);
    // 加入頭部
    head.add(smile);
  } else if (expressionType === 'grin') {
    // 露齒微笑：白色牙齒配紅唇框
    const grinGeo = new THREE.BoxGeometry(0.12, 0.045, 0.03);
    // 建立露齒網格
    const grin = new THREE.Mesh(grinGeo, whiteMat);
    // 設定位置
    grin.position.set(0, -0.08, 0.275);
    // 加入頭部
    head.add(grin);
  } else {
    // 專注微笑：小巧圓弧微笑
    const mouthGeo = new THREE.TorusGeometry(0.048, 0.015, 8, 12, Math.PI * 0.85);
    // 旋轉為微笑弧度
    mouthGeo.rotateZ(Math.PI * 1.07);
    // 建立嘴巴網格
    const mouth = new THREE.Mesh(mouthGeo, mouthMat);
    // 設定位置
    mouth.position.set(0, -0.075, 0.275);
    // 加入頭部
    head.add(mouth);
  }
}

// 依據性別與造型建立男生（戴帽/短髮）或女生（長髮/綁馬尾）頭飾的輔助函式
function addGenderHeadwearAndHair(head, gender, hairStyle, hairColor, hatColor) {
  // 建立平滑髮色材質
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.65 });

  // --- 男生造型 ---
  if (gender === 'male') {
    // 先建立男生圓潤短髮基底
    const baseHairGeo = new THREE.SphereGeometry(0.305, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
    // 建立短髮網格
    const baseHair = new THREE.Mesh(baseHairGeo, hairMat);
    // 略微向後傾斜露出額頭與眉毛
    baseHair.rotation.x = -0.22;
    // 開啟投射陰影
    baseHair.castShadow = true;
    // 加入頭部
    head.add(baseHair);

    // 男生戴帽子（鴨舌帽造型）
    if (hairStyle === 'hat') {
      // 建立帽子材質
      const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.5 });
      // 建立帽冠半球體
      const domeGeo = new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
      // 建立帽冠網格
      const dome = new THREE.Mesh(domeGeo, hatMat);
      // 設定帽冠位置
      dome.position.set(0, 0.03, -0.01);
      // 略微向後仰戴更有朝氣
      dome.rotation.x = -0.15;
      // 開啟投射陰影
      dome.castShadow = true;
      // 加入頭部
      head.add(dome);

      // 建立鴨舌帽前帽簷（扁平圓柱體）
      const brimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.03, 16);
      // 往前拉長形成鴨舌帽簷
      brimGeo.scale(1.0, 1.0, 1.35);
      // 建立帽簷網格
      const brim = new THREE.Mesh(brimGeo, hatMat);
      // 設定帽簷在額頭前方
      brim.position.set(0, 0.14, 0.24);
      // 微向上翹的角度
      brim.rotation.x = -0.12;
      // 開啟投射陰影
      brim.castShadow = true;
      // 加入頭部
      head.add(brim);
    } else {
      // 男生不戴帽子（額前加上圓潤瀏海髮束）
      const tuftGeo = new THREE.SphereGeometry(0.11, 10, 10);
      // 橫向拉寬成蓬鬆瀏海
      tuftGeo.scale(1.8, 0.8, 1.0);
      // 建立瀏海網格
      const tuft = new THREE.Mesh(tuftGeo, hairMat);
      // 設定位置在額頭上方
      tuft.position.set(0, 0.23, 0.16);
      // 加入頭部
      head.add(tuft);
    }
  }
  // --- 女生造型 ---
  else {
    // 先建立女生圓潤頭頂髮罩
    const crownGeo = new THREE.SphereGeometry(0.31, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
    // 建立髮罩網格
    const crown = new THREE.Mesh(crownGeo, hairMat);
    // 微向後傾露出可愛臉蛋
    crown.rotation.x = -0.18;
    // 開啟投射陰影
    crown.castShadow = true;
    // 加入頭部
    head.add(crown);

    // 女生長髮造型（後方及肩長髮 + 兩側垂墜長髮）
    if (hairStyle === 'longHair') {
      // 建立後方及肩長髮圓柱體
      const backLongGeo = new THREE.CylinderGeometry(0.28, 0.32, 0.58, 14);
      // 壓扁使其貼合背部
      backLongGeo.scale(1.05, 1.0, 0.65);
      // 建立後長髮網格
      const backLong = new THREE.Mesh(backLongGeo, hairMat);
      // 設定位置在後腦勺並向下垂至肩膀
      backLong.position.set(0, -0.16, -0.14);
      // 開啟投射陰影
      backLong.castShadow = true;
      // 加入頭部
      head.add(backLong);

      // 建立左右兩側臉頰旁的長髮束
      [-0.25, 0.25].forEach(sx => {
        // 建立側邊圓柱長髮束
        const sideLockGeo = new THREE.CylinderGeometry(0.075, 0.085, 0.52, 10);
        // 建立側髮網格
        const sideLock = new THREE.Mesh(sideLockGeo, hairMat);
        // 設定位置在臉頰兩側垂下
        sideLock.position.set(sx, -0.14, 0.04);
        // 開啟投射陰影
        sideLock.castShadow = true;
        // 加入頭部
        head.add(sideLock);
      });
    }
    // 女生綁馬尾造型（髮圈球 + 高馬尾髮束）
    else {
      // 建立亮色髮圈環
      const tieMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 });
      // 建立髮圈球幾何體
      const tieGeo = new THREE.SphereGeometry(0.08, 10, 10);
      // 建立髮圈網格
      const tie = new THREE.Mesh(tieGeo, tieMat);
      // 設定髮圈在後腦勺上方
      tie.position.set(0, 0.14, -0.29);
      // 加入頭部
      head.add(tie);

      // 建立高馬尾圓潤髮束
      const tailGeo = new THREE.CylinderGeometry(0.07, 0.14, 0.46, 12);
      // 建立馬尾網格
      const tail = new THREE.Mesh(tailGeo, hairMat);
      // 設定馬尾從髮圈處向後下方垂墜
      tail.position.set(0, -0.02, -0.38);
      // 向後自然垂擺角度
      tail.rotation.x = -0.45;
      // 開啟投射陰影
      tail.castShadow = true;
      // 加入頭部
      head.add(tail);
    }
  }
}

// 建立圓體走路路人或玩家模型的內部建構函式（支援放大比例、必備鞋色與頭頂玩家名稱）
function assembleWalkerMesh(config, playerName) {
  // 解構角色設定
  const {
    gender,
    hairStyle,
    outfitType,
    shirtColor,
    bottomColor,
    hairColor,
    hatColor,
    shoeColor,
    expression
  } = config;

  // 建立人物群組
  const person = new THREE.Group();
  // 建立皮膚色材質
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.55 });
  // 建立上衣與袖子材質
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 });
  // 建立下半身服裝材質
  const bottomMat = new THREE.MeshStandardMaterial({ color: bottomColor, roughness: 0.7 });
  // 建立鞋子材質（確保每個角色都有明確顏色）
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor || 0xf97316, roughness: 0.5 });

  // 建立圓潤頭部球體
  const headGeo = new THREE.SphereGeometry(0.3, 18, 16);
  // 建立頭部網格
  const head = new THREE.Mesh(headGeo, skinMat);
  // 設定頭部高度
  head.position.y = 1.78;
  // 開啟頭部投射陰影
  head.castShadow = true;
  // 加上明顯表情五官
  addFacialExpression(head, expression);
  // 加上男生帽子/短髮或女生長髮/馬尾
  addGenderHeadwearAndHair(head, gender, hairStyle, hairColor, hatColor);
  // 加入人物群組
  person.add(head);

  // 若為玩家角色，在頭頂上方加入玩家名稱標籤
  if (config.isPlayer) {
    const nameTag = createNameTagSprite(playerName);
    person.add(nameTag);
  }

  // 建立圓潤軀幹
  const torsoGeo = new THREE.CylinderGeometry(0.25, 0.27, 0.62, 16);
  // 建立軀幹網格
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  // 設定軀幹高度
  torso.position.y = 1.18;
  // 開啟投射陰影
  torso.castShadow = true;
  // 加入人物群組
  person.add(torso);

  // 建立圓潤肩膀球體
  const shoulderCapGeo = new THREE.SphereGeometry(0.25, 16, 12);
  // 建立肩膀圓頂網格
  const shoulderCap = new THREE.Mesh(shoulderCapGeo, shirtMat);
  // 設定位置在軀幹頂部
  shoulderCap.position.y = 1.48;
  // 加入人物群組
  person.add(shoulderCap);

  // --- 下半身服裝 ---
  if (outfitType === 'skirt') {
    // 女生裙子：圓潤梯形裙擺
    const skirtGeo = new THREE.CylinderGeometry(0.26, 0.42, 0.36, 18);
    // 建立裙子網格
    const skirt = new THREE.Mesh(skirtGeo, bottomMat);
    // 設定裙子位置
    skirt.position.y = 0.78;
    // 開啟投射陰影
    skirt.castShadow = true;
    // 加入人物群組
    person.add(skirt);
  } else {
    // 骨盆褲頭圓球
    const pelvisGeo = new THREE.SphereGeometry(0.265, 16, 12);
    // 建立骨盆網格
    const pelvis = new THREE.Mesh(pelvisGeo, bottomMat);
    // 設定位置
    pelvis.position.y = 0.86;
    // 加入人物群組
    person.add(pelvis);
  }

  // 建立圓潤袖子、手臂與手掌
  const sleeveGeo = new THREE.CylinderGeometry(0.095, 0.11, 0.22, 12);
  // 建立手臂圓柱幾何體
  const armGeo = new THREE.CylinderGeometry(0.075, 0.068, 0.42, 12);
  // 建立圓潤手掌球體
  const palmGeo = new THREE.SphereGeometry(0.088, 12, 12);

  // 儲存左右手臂樞軸
  const armPivots = [];
  // 走訪左右兩側
  [-1, 1].forEach(side => {
    // 建立肩關節擺動樞軸
    const armPivot = new THREE.Group();
    // 設定肩關節位置
    armPivot.position.set(side * 0.33, 1.4, 0);

    // 建立上衣短袖網格
    const sleeve = new THREE.Mesh(sleeveGeo, shirtMat);
    // 設定袖子位置
    sleeve.position.set(0, -0.09, 0);
    // 微向外張開
    sleeve.rotation.z = side * 0.14;
    // 開啟投射陰影
    sleeve.castShadow = true;
    // 加入手臂樞軸
    armPivot.add(sleeve);

    // 建立皮膚手臂網格
    const arm = new THREE.Mesh(armGeo, skinMat);
    // 設定手臂位置
    arm.position.set(side * 0.03, -0.32, 0);
    // 微向外張開
    arm.rotation.z = side * 0.14;
    // 開啟投射陰影
    arm.castShadow = true;
    // 加入手臂樞軸
    armPivot.add(arm);

    // 建立圓球手掌網格
    const palm = new THREE.Mesh(palmGeo, skinMat);
    // 設定手掌位置
    palm.position.set(side * 0.06, -0.54, 0);
    // 開啟投射陰影
    palm.castShadow = true;
    // 加入手臂樞軸
    armPivot.add(palm);

    // 加入人物群組
    person.add(armPivot);
    armPivots.push(armPivot);
  });

  // 建立圓頭鞋子幾何體
  const shoeGeo = new THREE.SphereGeometry(0.115, 12, 10);
  // 拉長鞋子前後長度並壓平鞋底
  shoeGeo.scale(0.98, 0.68, 1.48);

  // 儲存左右腿樞軸
  const legPivots = [];
  // 走訪左右兩側
  [-1, 1].forEach(side => {
    // 建立髖關節擺動樞軸
    const legPivot = new THREE.Group();
    // 設定髖關節位置
    legPivot.position.set(side * 0.13, 0.82, 0);

    // 長褲管
    if (outfitType === 'longPants') {
      // 建立長褲管圓柱幾何體
      const pantLegGeo = new THREE.CylinderGeometry(0.105, 0.095, 0.66, 12);
      // 建立長褲管網格
      const pantLeg = new THREE.Mesh(pantLegGeo, bottomMat);
      // 設定位置
      pantLeg.position.set(0, -0.33, 0);
      // 開啟投射陰影
      pantLeg.castShadow = true;
      // 加入腿部樞軸
      legPivot.add(pantLeg);
    }
    // 短褲管 + 皮膚小腿
    else if (outfitType === 'shorts') {
      // 建立短褲褲管圓柱幾何體
      const shortLegGeo = new THREE.CylinderGeometry(0.115, 0.12, 0.28, 12);
      // 建立短褲褲管網格
      const shortLeg = new THREE.Mesh(shortLegGeo, bottomMat);
      // 設定位置
      shortLeg.position.set(0, -0.14, 0);
      // 開啟投射陰影
      shortLeg.castShadow = true;
      // 加入腿部樞軸
      legPivot.add(shortLeg);

      // 建立下方皮膚小腿圓柱幾何體
      const calfGeo = new THREE.CylinderGeometry(0.085, 0.078, 0.42, 12);
      // 建立小腿網格
      const calf = new THREE.Mesh(calfGeo, skinMat);
      // 設定位置
      calf.position.set(0, -0.45, 0);
      // 開啟投射陰影
      calf.castShadow = true;
      // 加入腿部樞軸
      legPivot.add(calf);
    }
    // 裙下圓潤雙腿
    else {
      // 建立皮膚雙腿圓柱幾何體
      const bareLegGeo = new THREE.CylinderGeometry(0.09, 0.078, 0.66, 12);
      // 建立雙腿網格
      const bareLeg = new THREE.Mesh(bareLegGeo, skinMat);
      // 設定位置
      bareLeg.position.set(0, -0.33, 0);
      // 開啟投射陰影
      bareLeg.castShadow = true;
      // 加入腿部樞軸
      legPivot.add(bareLeg);
    }

    // 建立有顏色的圓頭鞋子網格
    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    // 設定鞋子在腳踝底部並略向前突出
    shoe.position.set(0, -0.68, 0.04);
    // 開啟投射陰影
    shoe.castShadow = true;
    // 加入腿部樞軸
    legPivot.add(shoe);

    // 加入人物群組
    person.add(legPivot);
    legPivots.push(legPivot);
  });

  // 將整個人物放大為較大尺寸（1.38 倍）
  person.scale.setScalar(1.38);

  // 儲存四肢樞軸參考
  person.userData = {
    leftLeg: legPivots[0],
    rightLeg: legPivots[1],
    leftArm: armPivots[0],
    rightArm: armPivots[1],
    isCyclist: false
  };
  // 回傳組合好的路人/玩家模型
  return person;
}

// 建立圓體騎腳踏車騎士模型的內部建構函式（支援放大比例與必備鞋色）
function assembleCyclistMesh(config, bikeColor) {
  // 解構角色設定
  const {
    gender,
    hairStyle,
    outfitType,
    shirtColor,
    bottomColor,
    hairColor,
    hatColor,
    shoeColor,
    expression
  } = config;

  // 建立騎士與腳踏車的總群組
  const cyclist = new THREE.Group();
  // 建立車輪深黑橡膠材質
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
  // 建立輪胎白線材質
  const whiteStripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  // 建立車架亮色材質
  const frameMat = new THREE.MeshStandardMaterial({ color: bikeColor, roughness: 0.4 });
  // 建立踏板材質
  const pedalMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });
  // 建立皮膚色材質
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.55 });
  // 建立騎士上衣與袖子材質
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 });
  // 建立下半身服裝材質
  const bottomMat = new THREE.MeshStandardMaterial({ color: bottomColor, roughness: 0.7 });
  // 建立鞋子材質（確保每個角色都有明確顏色）
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor || 0x38bdf8, roughness: 0.5 });

  // 設定放大的輪胎半徑
  const wheelRadius = 0.52;
  // 建立較大的扁平圓柱體作為腳踏車輪胎
  const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.11, 18);
  // 將圓柱旋轉 90 度使其像輪子一樣直立
  wheelGeo.rotateZ(Math.PI / 2);

  // 建立輪胎白線圓環幾何體
  const whiteLineGeo = new THREE.TorusGeometry(wheelRadius - 0.05, 0.022, 8, 24);
  // 旋轉圓環使其與輪胎側面平行
  whiteLineGeo.rotateY(Math.PI / 2);

  // 定義前後輪 Z 座標
  const wheelZList = [0.72, -0.72];
  // 走訪前後輪建立輪胎與兩側白線
  wheelZList.forEach(wz => {
    // 建立輪胎網格
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    // 設定輪胎位置
    wheel.position.set(0, wheelRadius, wz);
    // 開啟投射陰影
    wheel.castShadow = true;
    // 加入腳踏車群組
    cyclist.add(wheel);

    // 建立輪胎外側白線網格
    const outerLine = new THREE.Mesh(whiteLineGeo, whiteStripeMat);
    // 設定外側白線位置
    outerLine.position.set(0.06, wheelRadius, wz);
    // 加入腳踏車群組
    cyclist.add(outerLine);

    // 建立輪胎內側白線網格
    const innerLine = new THREE.Mesh(whiteLineGeo, whiteStripeMat);
    // 設定內側白線位置
    innerLine.position.set(-0.06, wheelRadius, wz);
    // 加入腳踏車群組
    cyclist.add(innerLine);
  });

  // 建立車身主橫樑圓管幾何體
  const frameGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.44, 10);
  // 旋轉為水平方向
  frameGeo.rotateX(Math.PI / 2);
  // 建立車架網格
  const frame = new THREE.Mesh(frameGeo, frameMat);
  // 設定車架高度
  frame.position.set(0, 0.76, 0);
  // 開啟投射陰影
  frame.castShadow = true;
  // 加入腳踏車群組
  cyclist.add(frame);

  // 建立座管圓柱幾何體連接車架與坐墊
  const seatPostGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.3, 8);
  // 建立座管網格
  const seatPost = new THREE.Mesh(seatPostGeo, frameMat);
  // 設定座管位置
  seatPost.position.set(0, 0.9, -0.26);
  // 加入腳踏車群組
  cyclist.add(seatPost);

  // 建立圓潤坐墊球體幾何體
  const saddleGeo = new THREE.SphereGeometry(0.16, 12, 10);
  // 壓扁拉長成坐墊形狀
  saddleGeo.scale(1.1, 0.45, 1.4);
  // 建立坐墊網格
  const saddle = new THREE.Mesh(saddleGeo, tireMat);
  // 設定坐墊高度
  saddle.position.set(0, 1.05, -0.26);
  // 開啟投射陰影
  saddle.castShadow = true;
  // 加入腳踏車群組
  cyclist.add(saddle);

  // 建立車手把橫桿圓柱幾何體
  const handleGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.72, 8);
  // 旋轉使其橫向放置
  handleGeo.rotateZ(Math.PI / 2);
  // 建立車手把網格
  const handle = new THREE.Mesh(handleGeo, tireMat);
  // 設定車手把位置在前方上方
  handle.position.set(0, 1.18, 0.58);
  // 開啟投射陰影
  handle.castShadow = true;
  // 加入腳踏車群組
  cyclist.add(handle);

  // 建立踏板擺盪群組（僅前後小角度擺盪，不可 360 度旋轉）
  const pedalPivot = new THREE.Group();
  // 設定踏板擺盪軸心位置
  pedalPivot.position.set(0, 0.58, 0.02);

  // 建立踏板方塊幾何體
  const pedalGeo = new THREE.BoxGeometry(0.2, 0.055, 0.18);
  // 建立左踏板網格
  const leftPedal = new THREE.Mesh(pedalGeo, pedalMat);
  // 設定左踏板位置
  leftPedal.position.set(-0.24, 0, 0.14);
  // 開啟投射陰影
  leftPedal.castShadow = true;
  // 加入踏板擺盪群組
  pedalPivot.add(leftPedal);

  // 建立右踏板網格
  const rightPedal = new THREE.Mesh(pedalGeo, pedalMat);
  // 設定右踏板位置
  rightPedal.position.set(0.24, 0, -0.14);
  // 開啟投射陰影
  rightPedal.castShadow = true;
  // 加入踏板擺盪群組
  pedalPivot.add(rightPedal);

  // 將踏板擺盪群組加入腳踏車總群組
  cyclist.add(pedalPivot);

  // 建立圓潤騎士軀幹
  const bodyGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.56, 16);
  // 建立騎士身體網格
  const body = new THREE.Mesh(bodyGeo, shirtMat);
  // 設定騎士坐在坐墊上方並微微前傾
  body.position.set(0, 1.34, -0.18);
  // 身體前傾角度
  body.rotation.x = 0.26;
  // 開啟投射陰影
  body.castShadow = true;
  // 加入騎士群組
  cyclist.add(body);

  // 建立騎士圓潤肩膀球體
  const shoulderCapGeo = new THREE.SphereGeometry(0.24, 16, 12);
  // 建立肩膀圓頂網格
  const shoulderCap = new THREE.Mesh(shoulderCapGeo, shirtMat);
  // 設定位置在軀幹頂部
  shoulderCap.position.set(0, 1.6, -0.11);
  // 加入騎士群組
  cyclist.add(shoulderCap);

  // 建立騎士下半身（短褲/長褲骨盆或裙擺）
  if (outfitType === 'skirt') {
    // 女生騎車裙擺
    const skirtGeo = new THREE.CylinderGeometry(0.25, 0.38, 0.28, 16);
    // 建立裙擺網格
    const skirt = new THREE.Mesh(skirtGeo, bottomMat);
    // 設定位置在坐墊上方
    skirt.position.set(0, 1.1, -0.24);
    // 開啟投射陰影
    skirt.castShadow = true;
    // 加入群組
    cyclist.add(skirt);
  } else {
    // 骨盆圓球
    const pelvisGeo = new THREE.SphereGeometry(0.255, 16, 12);
    // 建立骨盆網格
    const pelvis = new THREE.Mesh(pelvisGeo, bottomMat);
    // 設定位置
    pelvis.position.set(0, 1.1, -0.24);
    // 加入群組
    cyclist.add(pelvis);
  }

  // 建立騎士圓潤頭部球體
  const headGeo = new THREE.SphereGeometry(0.29, 18, 16);
  // 建立騎士頭部網格
  const head = new THREE.Mesh(headGeo, skinMat);
  // 設定騎士頭部高度
  head.position.set(0, 1.9, -0.05);
  // 開啟投射陰影
  head.castShadow = true;
  // 加上明顯表情五官
  addFacialExpression(head, expression);
  // 加上男生帽子/短髮或女生長髮/馬尾
  addGenderHeadwearAndHair(head, gender, hairStyle, hairColor, hatColor);
  // 加入騎士群組
  cyclist.add(head);

  // 建立騎士袖子與手臂（向前伸握住車手把）
  const sleeveGeo = new THREE.CylinderGeometry(0.09, 0.105, 0.2, 12);
  // 傾斜袖子對準手把方向
  sleeveGeo.rotateX(Math.PI / 2 - 0.42);
  // 建立手臂圓柱幾何體
  const armGeo = new THREE.CylinderGeometry(0.072, 0.065, 0.44, 12);
  // 傾斜手臂連接袖口與手把
  armGeo.rotateX(Math.PI / 2 - 0.42);
  // 建立圓潤手掌球幾何體
  const palmGeo = new THREE.SphereGeometry(0.085, 12, 12);

  // 建立左右手臂與袖子
  [-1, 1].forEach(side => {
    // 建立上衣短袖網格
    const sleeve = new THREE.Mesh(sleeveGeo, shirtMat);
    // 設定短袖在肩膀前方
    sleeve.position.set(side * 0.29, 1.5, 0.02);
    // 開啟投射陰影
    sleeve.castShadow = true;
    // 加入群組
    cyclist.add(sleeve);

    // 建立皮膚手臂網格
    const arm = new THREE.Mesh(armGeo, skinMat);
    // 設定手臂位置
    arm.position.set(side * 0.31, 1.32, 0.3);
    // 開啟投射陰影
    arm.castShadow = true;
    // 加入群組
    cyclist.add(arm);

    // 建立圓球手掌網格
    const palm = new THREE.Mesh(palmGeo, skinMat);
    // 設定手掌緊握車手把
    palm.position.set(side * 0.33, 1.18, 0.56);
    // 開啟投射陰影
    palm.castShadow = true;
    // 加入群組
    cyclist.add(palm);
  });

  // 建立騎士圓頭鞋子幾何體
  const shoeGeo = new THREE.SphereGeometry(0.11, 12, 10);
  // 拉長鞋子形狀
  shoeGeo.scale(0.98, 0.68, 1.48);

  // 建立騎士左右腿擺動樞軸
  const legPivots = [];
  // 走訪左右兩側
  [-1, 1].forEach(side => {
    // 建立髖關節擺動樞軸
    const legPivot = new THREE.Group();
    // 設定髖關節位置
    legPivot.position.set(side * 0.2, 1.08, -0.18);

    // 長褲管
    if (outfitType === 'longPants') {
      // 長褲管延伸至腳踝
      const pantLegGeo = new THREE.CylinderGeometry(0.1, 0.09, 0.54, 12);
      // 建立長褲網格
      const pantLeg = new THREE.Mesh(pantLegGeo, bottomMat);
      // 設定位置與前傾角度
      pantLeg.position.set(0, -0.25, 0.12);
      // 腿部向前斜傾對準踏板
      pantLeg.rotation.x = -0.35;
      // 開啟投射陰影
      pantLeg.castShadow = true;
      // 加入腿部樞軸
      legPivot.add(pantLeg);
    } else {
      // 短褲褲管或裙下大腿
      const upperLegGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.24, 12);
      // 建立大腿段網格
      const upperLeg = new THREE.Mesh(upperLegGeo, outfitType === 'shorts' ? bottomMat : skinMat);
      // 設定位置
      upperLeg.position.set(0, -0.11, 0.05);
      // 向前斜傾角度
      upperLeg.rotation.x = -0.35;
      // 開啟投射陰影
      upperLeg.castShadow = true;
      // 加入腿部樞軸
      legPivot.add(upperLeg);

      // 皮膚小腿段
      const lowerLegGeo = new THREE.CylinderGeometry(0.085, 0.075, 0.34, 12);
      // 建立小腿網格
      const lowerLeg = new THREE.Mesh(lowerLegGeo, skinMat);
      // 設定位置
      lowerLeg.position.set(0, -0.36, 0.16);
      // 向前斜傾角度
      lowerLeg.rotation.x = -0.35;
      // 開啟投射陰影
      lowerLeg.castShadow = true;
      // 加入腿部樞軸
      legPivot.add(lowerLeg);
    }

    // 建立有顏色的騎士圓頭鞋子網格踩在踏板上
    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    // 設定鞋子位置
    shoe.position.set(0, -0.5, 0.25);
    // 開啟投射陰影
    shoe.castShadow = true;
    // 加入腿部樞軸
    legPivot.add(shoe);

    // 加入總群組並記錄樞軸
    cyclist.add(legPivot);
    legPivots.push(legPivot);
  });

  // 將整組腳踏車與騎士放大為較大尺寸（1.35 倍）
  cyclist.scale.setScalar(1.35);

  // 儲存踏板擺盪群組與雙腿樞軸參考
  cyclist.userData = {
    isCyclist: true,
    pedalPivot,
    leftLeg: legPivots[0],
    rightLeg: legPivots[1]
  };
  // 回傳組合好的腳踏車騎士模型
  return cyclist;
}

// 重建新增的玩家角色模型（包含最新性別、髮型、服裝、表情與頭頂玩家名稱）
function rebuildPlayerMesh(playerConfig, playerName) {
  // 若尚未建立玩家物件則略過
  if (!playerCharacter) return;

  // 記錄目前位置與進度
  const prevPos = playerCharacter.mesh ? playerCharacter.mesh.position.clone() : playerCharacter.start.clone();
  // 從場景移除舊玩家模型
  if (playerCharacter.mesh) {
    scene.remove(playerCharacter.mesh);
  }

  // 標記為玩家角色
  playerConfig.isPlayer = true;
  // 建立新的玩家模型
  const newMesh = assembleWalkerMesh(playerConfig, playerName);
  // 還原座標
  newMesh.position.copy(prevPos);
  // 朝向目前移動目標點
  const targetPoint = playerCharacter.direction === 1 ? playerCharacter.end : playerCharacter.start;
  newMesh.lookAt(targetPoint);

  // 加入場景並更新參考
  scene.add(newMesh);
  playerCharacter.mesh = newMesh;
  playerCharacter.config = playerConfig;
  playerCharacter.playerName = playerName;
}

// 建立既有路人、單車騎士，以及從橘樹與綠樹椅子前方出發的新增玩家角色
function createTravelers(initialPlayerConfig, initialPlayerName) {
  // 清空現有移動者陣列並移除舊 mesh 避免重複
  travelers.forEach(item => {
    if (item.mesh && scene) {
      scene.remove(item.mesh);
    }
  });
  travelers = [];

  // 1. 騎紅色腳踏車的男生（戴帽 + 短褲 + 開心笑 + 亮橘鞋）
  const c1Config = {
    gender: 'male',
    hairStyle: 'hat',
    outfitType: 'shorts',
    shirtColor: 0xef4444,
    bottomColor: 0x1e3a8a,
    hairColor: 0x1e293b,
    hatColor: 0xfacc15,
    shoeColor: 0xf97316,
    expression: 'happy'
  };
  const cyclist1 = assembleCyclistMesh(c1Config, 0xf43f5e);
  scene.add(cyclist1);
  travelers.push({
    mesh: cyclist1,
    isCyclist: true,
    start: new THREE.Vector3(-24, 1.2, 0),
    end: new THREE.Vector3(10, 1.2, 0),
    speed: 0.065,
    progress: 0.1,
    direction: 1,
    crossedBridge1: false,
    crossedBridge2: false
  });

  // 2. 騎藍色腳踏車的女生（綁馬尾 + 短褲 + 露齒笑 + 桃紅鞋）
  const c2Config = {
    gender: 'female',
    hairStyle: 'ponytail',
    outfitType: 'shorts',
    shirtColor: 0x38bdf8,
    bottomColor: 0x334155,
    hairColor: 0x451a03,
    hatColor: 0xffffff,
    shoeColor: 0xf43f5e,
    expression: 'grin'
  };
  const cyclist2 = assembleCyclistMesh(c2Config, 0x0ea5e9);
  scene.add(cyclist2);
  travelers.push({
    mesh: cyclist2,
    isCyclist: true,
    start: new THREE.Vector3(0, 1.2, -3),
    end: new THREE.Vector3(28, 1.2, -3),
    speed: 0.055,
    progress: 0.7,
    direction: -1,
    crossedBridge1: false,
    crossedBridge2: false
  });

  // 3. 散步的女生 A（長髮 + 裙子 + 開心笑 + 亮紅鞋）
  const w1Config = {
    gender: 'female',
    hairStyle: 'longHair',
    outfitType: 'skirt',
    shirtColor: 0xfacc15,
    bottomColor: 0xec4899,
    hairColor: 0x7c2d12,
    hatColor: 0xffffff,
    shoeColor: 0xef4444,
    expression: 'happy'
  };
  const walker1 = assembleWalkerMesh(w1Config);
  scene.add(walker1);
  travelers.push({
    mesh: walker1,
    isCyclist: false,
    start: new THREE.Vector3(-15, 1.2, -6),
    end: new THREE.Vector3(-15, 1.2, 6),
    speed: 0.025,
    progress: 0.2,
    direction: 1,
    crossedBridge1: false,
    crossedBridge2: false
  });

  // 4. 散步的男生 B（短髮 + 長褲 + 專注微笑 + 亮黃鞋）
  const w2Config = {
    gender: 'male',
    hairStyle: 'shortHair',
    outfitType: 'longPants',
    shirtColor: 0xa855f7,
    bottomColor: 0x1e293b,
    hairColor: 0x0f172a,
    hatColor: 0xffffff,
    shoeColor: 0xfacc15,
    expression: 'focused'
  };
  const walker2 = assembleWalkerMesh(w2Config);
  scene.add(walker2);
  travelers.push({
    mesh: walker2,
    isCyclist: false,
    start: new THREE.Vector3(23, 1.2, -12),
    end: new THREE.Vector3(23, 1.2, 0),
    speed: 0.022,
    progress: 0.5,
    direction: 1,
    crossedBridge1: false,
    crossedBridge2: false
  });

  // 5. 新增的玩家角色：起點位於中央平台橘樹 (x=1, z=-5.5) 與綠樹旁長椅 (x=4, z=5.2) 的椅子前方
  const pCfg = Object.assign({}, initialPlayerConfig || {}, { isPlayer: true });
  const pName = initialPlayerName || '玩家';
  const playerMesh = assembleWalkerMesh(pCfg, pName);
  const pStart = PLAYER_START_POS.clone();
  const pEnd = new THREE.Vector3(-14, 1.2, 0);
  playerMesh.position.copy(pStart);
  scene.add(playerMesh);

  playerCharacter = {
    mesh: playerMesh,
    isCyclist: false,
    isPlayer: true,
    config: pCfg,
    playerName: pName,
    start: pStart,
    end: pEnd,
    speed: 0.032,
    progress: 0.0,
    direction: 1,
    crossedBridge1: false,
    crossedBridge2: false
  };
  travelers.push(playerCharacter);
}

// 檢查角色是否走過橋樑，若走過則在地面生成紅色圈圈；並檢查是否踩到紅色圈圈觸發問答題
function handleBridgeAndRedCircles(t, time, pausedForQuiz) {
  const pos = t.mesh.position;

  // 橋樑 1 (x: -9 ~ -4, z: 0)：當角色走過橋樑左端 (x < -4.4) 時，在左平台生成紅色圈圈
  if (pos.x < -4.4 && Math.abs(pos.z) < 2.2 && !t.crossedBridge1) {
    t.crossedBridge1 = true;
    spawnRedCircleAt(-11.5, 0, 'circle_left_1');
  }
  // 橋樑 2 (x: 12 ~ 17, z: -3)：當角色走過橋樑右端 (x > 17.4) 時，在右平台生成紅色圈圈
  if (pos.x > 17.4 && Math.abs(pos.z + 3) < 2.2 && !t.crossedBridge2) {
    t.crossedBridge2 = true;
    spawnRedCircleAt(20.5, -3, 'circle_right_1');
  }

  // 若目前正在作答問答題視窗，先暫停重複觸發
  if (pausedForQuiz) return;

  // 檢查所有紅色圈圈的踩踏狀態
  redCircles.forEach(c => {
    // 呼吸動態縮放提示
    const pulse = 1 + Math.sin(time * 5) * 0.08;
    c.ringMesh.scale.set(pulse, pulse, 1);

    // 計算角色與紅色圈圈的水平距離
    const dx = pos.x - c.x;
    const dz = pos.z - c.z;
    const dist = Math.hypot(dx, dz);

    // 當角色踩到紅色圈圈範圍內 (dist < 1.15) 且尚未觸發過時觸發問答題
    if (dist < 1.15 && !c.hasTriggered) {
      c.hasTriggered = true;
      if (typeof onCircleSteppedCallback === 'function') {
        onCircleSteppedCallback(c.id, t.isPlayer ? (playerCharacter.playerName || '玩家') : '路人');
      }
    }
  });
}

// 每幀更新場景動畫：所有人物持續走動或騎腳踏車移動，不停留在原地
function updateSceneAnimation(time, pausedForQuiz) {
  // 更新兩個相連盪鞦韆的自然前後擺盪角度
  swings.forEach(s => {
    // 盪鞦韆持續微風擺盪
    s.pivot.rotation.x = Math.sin(time * 2.2 + s.phase) * 0.35;
  });

  // 走訪每一位移動者並持續更新位置與動作
  travelers.forEach(t => {
    if (!pausedForQuiz) {
      // 計算起點到終點的總距離
      const dist = t.start.distanceTo(t.end);
      // 根據速度與距離持續更新移動進度比例 (0 到 1 之間)
      t.progress += (t.speed / dist) * t.direction;

      // 如果抵達終點，則掉頭往回走
      if (t.progress >= 1) {
        t.progress = 1;
        t.direction = -1;
      } 
      // 如果回到起點，則掉頭往前走
      else if (t.progress <= 0) {
        t.progress = 0;
        t.direction = 1;
      }

      // 使用線性插值計算當前的 3D 座標位置
      t.mesh.position.lerpVectors(t.start, t.end, t.progress);
    }

    // 決定目前的目標點並讓模型朝向移動方向
    const targetPoint = t.direction === 1 ? t.end : t.start;
    t.mesh.lookAt(targetPoint);

    // 如果是走路的路人或玩家，加入雙手與雙腿交替擺動及上下起伏
    if (!t.mesh.userData.isCyclist) {
      // 計算擺動角度
      const swing = pausedForQuiz ? 0 : Math.sin(time * 8) * 0.45;
      // 左腿前後擺動
      t.mesh.userData.leftLeg.rotation.x = swing;
      // 右腿反向擺動
      t.mesh.userData.rightLeg.rotation.x = -swing;
      // 左手反向擺動
      t.mesh.userData.leftArm.rotation.x = -swing * 0.85;
      // 右手同向擺動
      t.mesh.userData.rightArm.rotation.x = swing * 0.85;
      // 走路上下起伏
      t.mesh.position.y = 1.2 + (pausedForQuiz ? 0 : Math.abs(Math.sin(time * 8)) * 0.05);
    } else {
      // 計算踏板前後擺動角度（限制在 ±0.35 弧度內，絕不 360 度旋轉）
      const pedalAngle = pausedForQuiz ? 0 : Math.sin(time * 8) * 0.35;
      // 踏板前後擺動
      t.mesh.userData.pedalPivot.rotation.x = pedalAngle;
      // 左腳跟隨踏板擺動
      t.mesh.userData.leftLeg.rotation.x = pedalAngle * 0.7;
      // 右腳反向跟隨踏板擺動
      t.mesh.userData.rightLeg.rotation.x = -pedalAngle * 0.7;
      // 騎車上下微震
      t.mesh.position.y = 1.2 + (pausedForQuiz ? 0 : Math.sin(time * 15) * 0.015);
    }

    // 檢查過橋生成紅色圈圈與踩踏觸發問答題
    handleBridgeAndRedCircles(t, time, pausedForQuiz);
  });
}