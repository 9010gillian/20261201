// 宣告 Three.js 透視攝影機變數
let camera;
// 宣告 Three.js WebGL 渲染器變數
let renderer;
// 宣告控制視角範圍大小的 viewSize 變數（滾輪會改變此數值來進行縮放）
let viewSize = 26;
// 宣告攝影機觀察的場景中心目標點
const lookAtTarget = new THREE.Vector3(3, 1, -2);

// 宣告攝影機水平旋轉角度（方位角，預設從右上方斜俯視）
let cameraAzimuth = Math.PI / 4;
// 宣告攝影機俯視角度（仰角，預設 35 度，範圍限制在 50 度到 15 度之間）
let cameraElevation = 35;

// 宣告左上方新增玩家角色設定面板的 DOM 元件參考
let nameInput, genderSelect, hairSelect, outfitSelect, exprSelect;
// 宣告問答題彈窗 DOM 元件參考
let quizModal = null;
// 宣告是否因問答題彈窗開啟而暫停移動的旗標
let isQuizOpen = false;
// 宣告問答題庫
const quizQuestions = [
  {
    q: '踩到橋後的紅色圈圈了！下列哪一項是連線不同綠色平台的設施？',
    options: ['黃色欄杆橋樑', '深藍色海面', '雙人盪鞦韆'],
    answer: 0
  },
  {
    q: '走過橋樑後地面出現紅色圈圈，踩上去會觸發什麼互動？',
    options: ['直接跳回海面', '出現問答題', '讓樹變色'],
    answer: 1
  },
  {
    q: '在這個 3D 公園場景中，滾動滑鼠滾輪可以調整哪一項視角參數？',
    options: ['viewSize 縮放大小', '路燈數量', '平台高度'],
    answer: 0
  }
];
// 記錄目前題目索引
let currentQuizIndex = 0;

// 預設的新增玩家角色設定
let playerConfig = {
  gender: 'female',
  hairStyle: 'ponytail',
  outfitType: 'skirt',
  shirtColor: 0xec4899,
  bottomColor: 0x3b82f6,
  hairColor: 0x451a03,
  hatColor: 0xfacc15,
  shoeColor: 0xfacc15,
  expression: 'happy',
  isPlayer: true
};
// 預設玩家名稱
let currentPlayerName = '小旅人';

// p5.js 的初始化設定函式，程式啟動時執行一次
function setup() {
  // 隱藏 p5 預設的 2D 畫布，因為我們將使用 Three.js 的 WebGL 畫布
  noCanvas();

  // 呼叫 scene.js 中的函式建立 3D 場景、燈光、平台與道具，並註冊踩到紅色圈圈回呼
  initScene((circleId, stepperName) => {
    openQuizModal(stepperName);
  });

  // 建立既有路人、單車騎士與新增的玩家角色（起點在橘樹與綠樹椅子前方）
  createTravelers(playerConfig, currentPlayerName);

  // 計算當前視窗的寬高比
  const aspect = windowWidth / windowHeight;
  // 建立透視攝影機 (PerspectiveCamera)，視角為 40 度
  camera = new THREE.PerspectiveCamera(40, aspect, 0.1, 500);
  // 根據初始 viewSize、俯視角度與水平旋轉角度更新攝影機位置
  updateCameraTransform();

  // 建立 Three.js WebGL 渲染器並開啟抗鋸齒功能
  renderer = new THREE.WebGLRenderer({ antialias: true });
  // 設定渲染器輸出尺寸為整個視窗大小
  renderer.setSize(windowWidth, windowHeight);
  // 設定設備像素比，確保在高解析度螢幕上畫面清晰
  renderer.setPixelRatio(window.devicePixelRatio);
  // 啟用渲染器的陰影貼圖計算
  renderer.shadowMap.enabled = true;
  // 設定陰影貼圖類型為 PCFSoftShadowMap 以獲得柔和陰影邊緣
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // 將 Three.js 生成的 Canvas DOM 元素加入到網頁的 body 中
  document.body.appendChild(renderer.domElement);

  // 建立左上方新增角色設定面板（含玩家名稱輸入）
  createCharacterUI();
  // 建立問答題彈窗（預設隱藏）
  createQuizModal();
}

// 在畫面左上方建立「新增角色」設定面板（可輸入玩家名稱並選擇性別、髮型、服裝與表情）
function createCharacterUI() {
  // 建立面板容器 div
  const panel = createDiv('');
  // 設定面板固定在畫面左上方並加上半透明毛玻璃樣式
  panel.style('position', 'fixed');
  panel.style('top', '14px');
  panel.style('left', '14px');
  panel.style('z-index', '20');
  panel.style('background', 'rgba(15, 23, 42, 0.86)');
  panel.style('color', '#f8fafc');
  panel.style('padding', '12px 14px');
  panel.style('border-radius', '12px');
  panel.style('font-family', 'sans-serif');
  panel.style('font-size', '13px');
  panel.style('box-shadow', '0 8px 24px rgba(0,0,0,0.25)');
  panel.style('backdrop-filter', 'blur(6px)');
  panel.style('min-width', '225px');

  // 阻止面板上的滑鼠事件冒泡影響 3D 畫布
  panel.elt.addEventListener('mousedown', e => e.stopPropagation());
  panel.elt.addEventListener('wheel', e => e.stopPropagation());

  // 建立面板標題（標示為新增角色）
  const title = createDiv('<strong>新增角色設定</strong>');
  title.style('margin-bottom', '8px');
  title.style('font-size', '14px');
  title.style('color', '#fde047');
  panel.child(title);

  // 輔助函式：建立一列標籤與控制項
  const addRow = (labelText) => {
    const row = createDiv('');
    row.style('display', 'flex');
    row.style('justify-content', 'space-between');
    row.style('align-items', 'center');
    row.style('margin-bottom', '6px');
    const lbl = createSpan(labelText);
    lbl.style('margin-right', '8px');
    row.child(lbl);
    panel.child(row);
    return row;
  };

  // 1. 輸入玩家名稱（輸入完會顯示在角色上方）
  const rName = addRow('玩家名稱：');
  nameInput = createInput(currentPlayerName);
  nameInput.style('width', '115px');
  nameInput.style('padding', '3px 6px');
  nameInput.style('border-radius', '6px');
  nameInput.style('border', '1px solid #64748b');
  nameInput.style('background', '#1e293b');
  nameInput.style('color', '#ffffff');
  nameInput.input(() => {
    currentPlayerName = nameInput.value();
    applyCharacterChanges();
  });
  nameInput.elt.addEventListener('change', () => {
    currentPlayerName = nameInput.value();
    applyCharacterChanges();
  });
  rName.child(nameInput);

  // 2. 選擇性別
  const rGender = addRow('性別：');
  genderSelect = createSelect();
  genderSelect.option('男生', 'male');
  genderSelect.option('女生', 'female');
  genderSelect.value(playerConfig.gender);
  genderSelect.changed(() => {
    if (genderSelect.value() === 'male') {
      hairSelect.value('hat');
      outfitSelect.value('shorts');
    } else {
      hairSelect.value('ponytail');
      outfitSelect.value('skirt');
    }
    applyCharacterChanges();
  });
  rGender.child(genderSelect);

  // 3. 選擇髮型/帽子
  const rHair = addRow('髮型/帽子：');
  hairSelect = createSelect();
  hairSelect.changed(() => applyCharacterChanges());
  rHair.child(hairSelect);

  // 4. 選擇服裝
  const rOutfit = addRow('服裝：');
  outfitSelect = createSelect();
  outfitSelect.changed(() => applyCharacterChanges());
  rOutfit.child(outfitSelect);

  // 5. 選擇表情
  const rExpr = addRow('表情：');
  exprSelect = createSelect();
  exprSelect.option('開心大笑', 'happy');
  exprSelect.option('露齒微笑', 'grin');
  exprSelect.option('專注微笑', 'focused');
  exprSelect.value(playerConfig.expression);
  exprSelect.changed(() => applyCharacterChanges());
  rExpr.child(exprSelect);

  // 初始化髮型與服裝選單內容
  updateHairAndOutfitOptions(playerConfig.gender, playerConfig.hairStyle, playerConfig.outfitType);
}

// 依據目前選擇的性別更新髮型與服裝選單選項
function updateHairAndOutfitOptions(gender, currentHair, currentOutfit) {
  hairSelect.elt.innerHTML = '';
  outfitSelect.elt.innerHTML = '';

  if (gender === 'male') {
    hairSelect.option('戴帽子', 'hat');
    hairSelect.option('不戴帽短髮', 'shortHair');
    outfitSelect.option('短褲', 'shorts');
    outfitSelect.option('長褲', 'longPants');
  } else {
    hairSelect.option('長髮', 'longHair');
    hairSelect.option('綁馬尾', 'ponytail');
    outfitSelect.option('裙子', 'skirt');
    outfitSelect.option('短褲', 'shorts');
  }

  if (currentHair) hairSelect.value(currentHair);
  if (currentOutfit) outfitSelect.value(currentOutfit);
}

// 將左上方設定面板的變更套用到新增的玩家角色
function applyCharacterChanges() {
  const newGender = genderSelect.value();
  let newOutfit = outfitSelect.value();

  if (newGender === 'female' && newOutfit === 'longPants') {
    newOutfit = 'skirt';
    outfitSelect.value('skirt');
  }
  if (newGender === 'male' && newOutfit === 'skirt') {
    newOutfit = 'shorts';
    outfitSelect.value('shorts');
  }

  playerConfig.gender = newGender;
  playerConfig.hairStyle = hairSelect.value();
  playerConfig.outfitType = newOutfit;
  playerConfig.expression = exprSelect.value();
  currentPlayerName = nameInput.value();

  rebuildPlayerMesh(playerConfig, currentPlayerName);
}

// 建立踩到紅色圈圈時彈出的問答題視窗
function createQuizModal() {
  quizModal = createDiv('');
  quizModal.style('position', 'fixed');
  quizModal.style('top', '50%');
  quizModal.style('left', '50%');
  quizModal.style('transform', 'translate(-50%, -50%)');
  quizModal.style('z-index', '40');
  quizModal.style('background', 'rgba(15, 23, 42, 0.95)');
  quizModal.style('color', '#f8fafc');
  quizModal.style('padding', '20px 24px');
  quizModal.style('border-radius', '14px');
  quizModal.style('border', '2px solid #ef4444');
  quizModal.style('box-shadow', '0 14px 36px rgba(0, 0, 0, 0.45)');
  quizModal.style('font-family', 'sans-serif');
  quizModal.style('min-width', '300px');
  quizModal.style('max-width', '420px');
  quizModal.style('display', 'none');

  quizModal.elt.addEventListener('mousedown', e => e.stopPropagation());
  quizModal.elt.addEventListener('wheel', e => e.stopPropagation());
}

// 開啟問答題視窗並填入題目與選項
function openQuizModal(stepperName) {
  if (!quizModal) return;
  isQuizOpen = true;

  const item = quizQuestions[currentQuizIndex % quizQuestions.length];
  currentQuizIndex += 1;

  quizModal.html('');

  const header = createDiv(`<strong>紅色圈圈問答題（觸發者：${stepperName}）</strong>`);
  header.style('color', '#fca5a5');
  header.style('font-size', '15px');
  header.style('margin-bottom', '10px');
  quizModal.child(header);

  const qText = createDiv(item.q);
  qText.style('font-size', '14px');
  qText.style('line-height', '1.5');
  qText.style('margin-bottom', '14px');
  quizModal.child(qText);

  const feedback = createDiv('');
  feedback.style('margin-top', '10px');
  feedback.style('font-size', '13px');
  feedback.style('min-height', '20px');

  item.options.forEach((optText, idx) => {
    const btn = createButton(optText);
    btn.style('display', 'block');
    btn.style('width', '100%');
    btn.style('text-align', 'left');
    btn.style('padding', '8px 12px');
    btn.style('margin-bottom', '8px');
    btn.style('border-radius', '8px');
    btn.style('border', '1px solid #475569');
    btn.style('background', '#1e293b');
    btn.style('color', '#f8fafc');
    btn.style('cursor', 'pointer');
    btn.mousePressed(() => {
      if (idx === item.answer) {
        feedback.html('答對了！可以關閉視窗繼續走動。');
        feedback.style('color', '#4ade80');
      } else {
        feedback.html('答錯囉，再試一次或關閉視窗繼續前進！');
        feedback.style('color', '#f87171');
      }
    });
    quizModal.child(btn);
  });

  quizModal.child(feedback);

  const closeBtn = createButton('繼續移動（關閉題目）');
  closeBtn.style('margin-top', '10px');
  closeBtn.style('padding', '7px 14px');
  closeBtn.style('border-radius', '8px');
  closeBtn.style('border', 'none');
  closeBtn.style('background', '#facc15');
  closeBtn.style('color', '#0f172a');
  closeBtn.style('font-weight', 'bold');
  closeBtn.style('cursor', 'pointer');
  closeBtn.mousePressed(() => {
    quizModal.style('display', 'none');
    isQuizOpen = false;
  });
  quizModal.child(closeBtn);

  quizModal.style('display', 'block');
}

// 根據 viewSize、俯視角度 (50°~15°) 與水平旋轉角計算並更新透視攝影機位置
function updateCameraTransform() {
  if (!camera) return;

  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const distance = viewSize / Math.tan(fovRad / 2);
  const elevRad = THREE.MathUtils.degToRad(cameraElevation);

  const offsetY = distance * Math.sin(elevRad);
  const horizontalDist = distance * Math.cos(elevRad);
  const offsetX = horizontalDist * Math.sin(cameraAzimuth);
  const offsetZ = horizontalDist * Math.cos(cameraAzimuth);

  camera.position.set(
    lookAtTarget.x + offsetX,
    lookAtTarget.y + offsetY,
    lookAtTarget.z + offsetZ
  );

  camera.lookAt(lookAtTarget);
}

// p5.js 的滑鼠拖曳事件監聽函式（按住滑鼠左鍵並移動時觸發）
function mouseDragged() {
  if (mouseButton === LEFT) {
    cameraAzimuth -= (mouseX - pmouseX) * 0.008;

    const mappedAngle = map(mouseY, 0, windowHeight, 50, 15);
    cameraElevation = constrain(mappedAngle, 15, 50);

    updateCameraTransform();
  }
}

// p5.js 的每幀繪圖迴圈函式
function draw() {
  const elapsedSeconds = millis() / 1000;
  updateSceneAnimation(elapsedSeconds, isQuizOpen);

  renderer.render(scene, camera);
}

// p5.js 的滑鼠滾輪事件監聽函式
function mouseWheel(event) {
  viewSize += event.delta * 0.02;
  viewSize = constrain(viewSize, 10, 65);
  updateCameraTransform();
  return false;
}

// p5.js 的視窗大小改變事件監聽函式
function windowResized() {
  camera.aspect = windowWidth / windowHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(windowWidth, windowHeight);
}