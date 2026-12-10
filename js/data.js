/* 動作資料庫（內建）。要新增動作，只要在 ROWS 最後加一行即可。
 * 欄位（以 | 分隔）：
 *   key | 中文名 | 英文名 | 圖片資料庫名稱 | 主要部位 | 器材 | 次要部位(逗號) | 使用姿勢 | 外觀特徵 | 動作說明
 * 器材：machine / dumbbell / barbell / cable / bodyweight / other
 * 姿勢：sit 坐 / lie 躺趴 / stand 站 / hang 懸吊撐 / floor 地板
 * 圖片：來自公有領域資料庫 free-exercise-db (Unlicense)，用「圖片資料庫名稱」推算檔名。
 *       若某張圖載入失敗，程式會嘗試用名稱比對修正，仍失敗就顯示替代圖。
 */
(function () {
  const WT = window.WT;

  WT.PARTS = ['胸部', '背部', '肩膀', '二頭肌', '三頭肌', '腹部', '臀部', '大腿前側', '大腿後側', '小腿', '全身'];
  WT.EQUIP = {
    machine: '固定式器械',
    dumbbell: '啞鈴',
    barbell: '槓鈴',
    cable: '滑輪',
    bodyweight: '徒手',
    other: '其他器材',
  };
  WT.EQUIP_FULL = {
    machine: '固定式器械 Machine',
    dumbbell: '啞鈴 Dumbbell',
    barbell: '槓鈴 Barbell',
    cable: '滑輪 Cable',
    bodyweight: '徒手 Bodyweight',
    other: '其他器材 Other',
  };
  WT.POSTURE = { sit: '坐著用', lie: '躺著／趴著用', stand: '站著用', hang: '懸吊／撐著用', floor: '在地板上' };

  WT.IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
  // 圖片資料庫的檔名規則：空白→底線、逗號與括號移除、斜線→底線
  WT.dbId = (name) => String(name).replace(/\//g, '_').replace(/[,()'’]/g, '').replace(/\s+/g, '_');

  const ROWS = [
    /* ---- 胸部 ---- */
    'bench-press|槓鈴臥推|Barbell Bench Press|Barbell Bench Press - Medium Grip|胸部|barbell|肩膀,三頭肌|lie|平躺長椅，槓鈴架在頭頂上方的架子上|平躺、雙腳踩穩、肩胛收緊，槓鈴下放到胸口中段再推回手臂伸直。',
    'incline-bench|上斜槓鈴臥推|Incline Barbell Bench Press|Barbell Incline Bench Press - Medium Grip|胸部|barbell|肩膀,三頭肌|lie|椅背斜向上的長椅，上面有槓鈴架|椅背約 30 度，槓鈴下放到上胸，主練上胸。',
    'db-bench|啞鈴臥推|Dumbbell Bench Press|Dumbbell Bench Press|胸部|dumbbell|肩膀,三頭肌|lie|平坦長椅旁放著成對啞鈴|兩手各持啞鈴平躺推舉，下放時可比槓鈴更深，兩側獨立出力。',
    'db-incline|上斜啞鈴推舉|Incline Dumbbell Press|Incline Dumbbell Press|胸部|dumbbell|肩膀,三頭肌|lie|椅背可調角度的長椅|上斜椅上雙手各持啞鈴向上推，著重上胸。',
    'db-fly|啞鈴飛鳥|Dumbbell Flyes|Dumbbell Flyes|胸部|dumbbell|肩膀|lie|平坦長椅，雙手向兩側打開|平躺、手肘微彎，雙臂向兩側打開到胸口有拉伸感，再沿弧線夾回。',
    'pec-deck|蝴蝶機夾胸|Pec Deck Fly|Butterfly|胸部|machine|肩膀|sit|有座椅與靠背，左右各一個可向前夾合的手臂|坐姿背靠椅背，雙臂向前夾合，頂點停一秒。',
    'chest-press|坐姿胸推機|Machine Chest Press|Machine Bench Press|胸部|machine|三頭肌,肩膀|sit|有座椅，胸前左右各一個把手，向前推出|坐姿背貼椅背，雙手握把手向前推到手臂接近伸直，緩慢收回。',
    'cable-cross|滑輪夾胸|Cable Crossover|Cable Crossover|胸部|cable|肩膀|stand|兩側高處各一個滑輪的大型龍門架|站在兩個滑輪中間，雙手由兩側高處向身體前下方夾合。',
    'pushup|伏地挺身|Push-Up|Pushups|胸部|bodyweight|三頭肌,肩膀,腹部|floor|不需器材，雙手撐地|身體成一直線，胸口下放接近地面再推起。',
    'dips-chest|雙槓撐體（胸）|Chest Dip|Dips - Chest Version|胸部|bodyweight|三頭肌,肩膀|hang|兩支平行的高槓桿|雙手撐在雙槓上，身體前傾下放再撐起，著重胸部。',
    'smith-bench|史密斯機臥推|Smith Machine Bench Press|Smith Machine Bench Press|胸部|machine|三頭肌,肩膀|lie|槓鈴被固定在上下滑動的軌道上，中間放一張長椅|平躺在史密斯機下，轉動槓鈴解鎖後下放推起，軌道固定較好控制。',

    /* ---- 背部 ---- */
    'lat-pulldown|滑輪下拉|Wide-Grip Lat Pulldown|Wide-Grip Lat Pulldown|背部|cable|二頭肌,肩膀|sit|高處滑輪，坐姿，大腿被壓墊固定，拉長桿到胸前|坐姿大腿壓在護墊下，寬握長桿，把桿拉到上胸，肩胛下沉。',
    'close-pulldown|窄握下拉|Close-Grip Lat Pulldown|Close-Grip Front Lat Pulldown|背部|cable|二頭肌|sit|高處滑輪搭配 V 型握把|握 V 型把手往下拉到胸口，著重背闊肌中下段。',
    'seated-row|坐姿滑輪划船|Seated Cable Row|Seated Cable Rows|背部|cable|二頭肌,肩膀|sit|低處滑輪，坐姿雙腳踩踏板，拉三角握把到腹部|坐直雙腳踩踏板，把握把拉向腹部，夾緊肩胛再慢慢放回。',
    'bb-row|槓鈴划船|Bent-Over Barbell Row|Bent Over Barbell Row|背部|barbell|二頭肌,肩膀|stand|地上的槓鈴，身體前傾握槓|髖部後推、背部打直，把槓鈴拉向腹部。',
    'db-row|單臂啞鈴划船|One-Arm Dumbbell Row|One-Arm Dumbbell Row|背部|dumbbell|二頭肌|stand|一手一膝撐在長椅上，另一手拉啞鈴|單手撐在長椅，另一手把啞鈴拉向髖部，手肘貼近身體。',
    'pullup|引體向上|Pull-Up|Pullups|背部|bodyweight|二頭肌|hang|高處橫桿，雙手抓桿懸吊|雙手正握略寬於肩，把下巴拉過橫桿再慢慢放下。',
    'chinup|反手引體向上|Chin-Up|Chin-Up|背部|bodyweight|二頭肌|hang|高處橫桿，手心朝向自己|反握橫桿，與引體向上類似但二頭肌參與更多。',
    'deadlift|槓鈴硬舉|Barbell Deadlift|Barbell Deadlift|背部|barbell|臀部,大腿後側|stand|地上放著裝片的槓鈴|雙腳與髖同寬，背打直，用腿與髖把槓鈴從地上拉到站直。',
    'tbar-row|T 槓划船|T-Bar Row|T-Bar Row with Handle|背部|barbell|二頭肌|stand|一端固定在地上的長槓，另一端裝重量片與握把|身體前傾，雙手握 V 把把重量拉向腹部。',
    'straight-arm|直臂下壓|Straight-Arm Pulldown|Straight-Arm Pulldown|背部|cable|肩膀|stand|高處滑輪，站姿握直桿或繩索|手臂微彎，從頭上把桿子向下壓到大腿前，感受背闊肌。',
    'machine-row|坐姿划船機|Machine Row|Leverage Iso Row|背部|machine|二頭肌,肩膀|sit|有胸墊與前方握把，坐著往身體拉|胸口貼緊胸墊，雙手握把拉向身體，夾背後放回。',
    'back-ext|背伸展|Back Extension|Hyperextensions (Back Extensions)|背部|bodyweight|臀部,大腿後側|lie|斜向的趴姿椅，腳踝被固定|髖部靠在墊上，身體由下垂抬到與腿成一直線。',
    'shrug|槓鈴聳肩|Barbell Shrug|Barbell Shrug|背部|barbell|肩膀|stand|站著，雙手握槓鈴垂在身前|手臂伸直，只用肩膀向上聳，頂點停一秒。',

    /* ---- 肩膀 ---- */
    'ohp|槓鈴肩推|Barbell Shoulder Press|Barbell Shoulder Press|肩膀|barbell|三頭肌,胸部|sit|有椅背的長椅放在深蹲架中|槓鈴從肩膀高度向正上方推到手臂伸直。',
    'db-press|啞鈴肩推|Dumbbell Shoulder Press|Dumbbell Shoulder Press|肩膀|dumbbell|三頭肌|sit|有椅背的長椅，雙手持啞鈴在肩旁|坐姿雙手各持啞鈴，從肩旁往上推到頭頂。',
    'arnold|阿諾推舉|Arnold Press|Arnold Dumbbell Press|肩膀|dumbbell|三頭肌|sit|坐姿持啞鈴，從胸前掌心朝內旋轉推起|從掌心朝向自己開始，上推過程中旋轉手腕到掌心朝前。',
    'lateral-raise|啞鈴側平舉|Dumbbell Lateral Raise|Side Lateral Raise|肩膀|dumbbell||stand|站姿，雙手持輕啞鈴向兩側舉起|手肘微彎，向兩側舉到與肩同高，著重中三角肌。',
    'front-raise|啞鈴前平舉|Dumbbell Front Raise|Front Dumbbell Raise|肩膀|dumbbell||stand|站姿，啞鈴向正前方舉起|手臂伸直，把啞鈴向前舉到與肩同高。',
    'shoulder-machine|坐姿肩推機|Machine Shoulder Press|Machine Shoulder (Military) Press|肩膀|machine|三頭肌|sit|有座椅與靠背，兩個把手在肩膀高度，向上推|坐姿背靠椅背，雙手握把向上推過頭頂。',
    'rear-delt-machine|反向飛鳥機|Reverse Pec Deck|Reverse Machine Flyes|肩膀|machine|背部|sit|面向椅背坐，雙手向身後打開|胸口貼著椅背，雙臂向後打開，練後三角與上背。',
    'rear-delt-db|俯身啞鈴反向飛鳥|Bent-Over Rear Delt Raise|Bent Over Dumbbell Rear Delt Raise With Head On Bench|肩膀|dumbbell|背部|lie|趴在上斜椅上，雙手各持啞鈴向兩側舉|胸口貼在上斜椅，手臂向兩側舉起，練後三角。',
    'cable-lateral|滑輪側平舉|Cable Lateral Raise|Standing Low-Pulley Deltoid Raise|肩膀|cable||stand|站在低處滑輪旁，單手向側邊拉起|側身站在滑輪旁，手臂向側舉到肩高，張力比啞鈴更連續。',
    'upright-row|槓鈴直立划船|Upright Barbell Row|Upright Barbell Row|肩膀|barbell|背部|stand|站姿握槓鈴貼著身體向上拉|握距略窄，手肘領先，把槓拉到胸口高度。',
    'face-pull|繩索面拉|Face Pull|Face Pull|肩膀|cable|背部|stand|高處滑輪掛繩索，拉向臉部|拉到臉部高度，手肘向外打開，肩胛後收。',

    /* ---- 二頭肌 ---- */
    'bb-curl|槓鈴彎舉|Barbell Curl|Barbell Curl|二頭肌|barbell||stand|站姿雙手握槓鈴，手心朝前|手肘固定在身體兩側，只用前臂把槓鈴彎舉到肩前。',
    'db-curl|啞鈴彎舉|Dumbbell Curl|Dumbbell Bicep Curl|二頭肌|dumbbell||stand|站姿雙手各持啞鈴垂在身側|手肘固定，把啞鈴彎舉到肩前並旋轉手腕。',
    'hammer|錘式彎舉|Hammer Curl|Alternate Hammer Curl|二頭肌|dumbbell||stand|站姿握啞鈴，手心朝向身體|手掌相對（像握錘子）彎舉，加強肱肌與前臂。',
    'preacher|牧師椅彎舉|Preacher Curl|Preacher Curl|二頭肌|barbell||sit|有斜面手臂墊的椅子|上臂貼在斜面墊上，隔離二頭肌彎舉。',
    'incline-curl|上斜啞鈴彎舉|Incline Dumbbell Curl|Alternate Incline Dumbbell Curl|二頭肌|dumbbell||lie|斜靠在上斜椅上，手臂向後垂下|上斜椅讓二頭肌被拉得更長，下放時完全伸展。',
    'cable-curl|滑輪彎舉|Cable Curl|Standing Biceps Cable Curl|二頭肌|cable||stand|面向低處滑輪，握直桿或 EZ 桿|站在滑輪前彎舉，全程保持張力。',
    'machine-curl|二頭彎舉機|Machine Bicep Curl|Machine Bicep Curl|二頭肌|machine||sit|有座椅與斜面手臂墊，握把向上彎|上臂貼墊，握把向肩膀方向彎舉。',
    'concentration|集中彎舉|Concentration Curl|Concentration Curls|二頭肌|dumbbell||sit|坐在長椅邊，手肘抵在大腿內側|手肘抵住大腿內側，單手慢速彎舉，專注二頭肌收縮。',

    /* ---- 三頭肌 ---- */
    'pushdown|滑輪三頭下壓|Triceps Pushdown|Triceps Pushdown|三頭肌|cable||stand|高處滑輪，握直桿向下壓|手肘夾在身體兩側，把桿子向下壓到手臂伸直。',
    'rope-pushdown|繩索三頭下壓|Rope Triceps Pushdown|Triceps Pushdown - Rope Attachment|三頭肌|cable||stand|高處滑輪掛繩索|下壓到底時把繩索向兩側拉開，收縮更完整。',
    'skull|仰臥三頭伸展|Skull Crusher|EZ-Bar Skullcrusher|三頭肌|barbell||lie|平躺長椅，EZ 槓在額頭上方|上臂固定，只彎曲手肘把槓放到額頭附近再伸直。',
    'cgbp|窄握臥推|Close-Grip Bench Press|Close-Grip Barbell Bench Press|三頭肌|barbell|胸部,肩膀|lie|平躺長椅，雙手握槓距離較窄|握距與肩同寬，手肘夾緊，推起時著重三頭肌。',
    'dips-tri|雙槓撐體（三頭）|Triceps Dip|Dips - Triceps Version|三頭肌|bodyweight|胸部,肩膀|hang|兩支平行的高槓桿|身體保持直立，手肘向後夾，下放再撐起。',
    'bench-dips|板凳撐體|Bench Dip|Bench Dips|三頭肌|bodyweight|胸部,肩膀|floor|背對長椅，雙手撐在椅緣|手撐在椅緣，雙腳向前伸，彎曲手肘下放再撐起。',
    'oh-ext|啞鈴頸後伸展|Overhead Dumbbell Triceps Extension|Standing Dumbbell Triceps Extension|三頭肌|dumbbell||stand|雙手握一顆啞鈴舉過頭頂|上臂貼近耳朵，彎曲手肘把啞鈴放到腦後再伸直。',
    'tri-machine|三頭伸展機|Machine Triceps Extension|Machine Triceps Extension|三頭肌|machine||sit|有座椅與手臂墊，握把向下壓|上臂貼墊，把握把向下壓到手臂伸直。',
    'cable-oh-ext|滑輪過頭伸展|Cable Overhead Triceps Extension|Triceps Overhead Extension with Rope|三頭肌|cable||stand|背對滑輪，繩索從身後經過頭頂|背對滑輪，雙手握繩索從頭後向前伸直。',
    'kickback|啞鈴後踢|Dumbbell Triceps Kickback|Tricep Dumbbell Kickback|三頭肌|dumbbell||stand|身體前傾，單手持啞鈴向後伸|上臂貼緊身體，只伸直手肘把啞鈴向後踢。',

    /* ---- 腹部 ---- */
    'crunch|仰臥捲腹|Crunch|Crunches|腹部|bodyweight||floor|平躺地板，膝蓋彎曲|下背貼地，只捲起上背，頂點吐氣。',
    'plank|棒式|Plank|Plank|腹部|bodyweight|肩膀|floor|前臂與腳尖撐地|身體成一直線，核心收緊，維持時間。',
    'hanging-leg|懸垂舉腿|Hanging Leg Raise|Hanging Leg Raise|腹部|bodyweight||hang|高處橫桿，雙手抓桿懸吊舉腿|雙手懸吊，捲起骨盆把雙腿舉到接近水平。',
    'cable-crunch|跪姿滑輪捲腹|Cable Crunch|Cable Crunch|腹部|cable||stand|跪在高處滑輪前，繩索握在頭旁|跪姿握繩索，捲起脊椎讓手肘靠近大腿。',
    'ab-machine|坐姿捲腹機|Ab Crunch Machine|Ab Crunch Machine|腹部|machine||sit|有座椅，胸前有墊子或把手，向前捲|坐姿雙手抓把手，捲起上身向前，腹部出力。',
    'ab-roller|腹輪|Ab Roller|Ab Roller|腹部|other||floor|一個帶把手的小輪子|跪姿握腹輪向前滾出，再用腹部拉回。',
    'russian-twist|俄羅斯轉體|Russian Twist|Russian Twist|腹部|bodyweight||floor|坐在地板上身體後傾，左右轉動|坐姿後傾、雙腳離地，左右轉動軀幹。',
    'leg-raise|仰臥抬腿|Lying Leg Raise|Flat Bench Lying Leg Raise|腹部|bodyweight||lie|平躺長椅或地面，雙腿抬起|雙腿併攏伸直抬起到垂直，緩慢放下但不碰地。',
    'air-bike|空中腳踏車|Air Bike|Air Bike|腹部|bodyweight||floor|平躺地板，雙腿交替像騎車|雙手放在頭旁，用手肘碰對側膝蓋。',
    'side-bend|槓鈴側彎|Barbell Side Bend|Barbell Side Bend|腹部|barbell||stand|站姿肩上扛槓鈴，身體向側邊彎|站直、左右彎，練腹斜肌。',

    /* ---- 臀部 ---- */
    'hip-thrust|槓鈴臀推|Barbell Hip Thrust|Barbell Hip Thrust|臀部|barbell|大腿後側|lie|上背靠在長椅，槓鈴放在髖部|肩胛靠椅，腳踩穩，把髖部推到與身體成一直線，頂點夾臀。',
    'glute-bridge|臀橋|Glute Bridge|Butt Lift (Bridge)|臀部|bodyweight|大腿後側|floor|平躺地板，膝蓋彎曲抬起髖部|平躺，腳跟踩地，把髖部抬起到身體成一直線。',
    'glute-kickback|四足後踢|Glute Kickback|Glute Kickback|臀部|bodyweight|大腿後側|floor|雙手雙膝撐地，一腳向後上方踢|四足跪姿，膝蓋彎曲把腳跟往天花板踢，感受臀部。',
    'abductor|髖外展機|Hip Abduction Machine|Thigh Abductor|臀部|machine||sit|有座椅，雙腿外側靠墊，向兩側打開|坐姿膝蓋外側頂住護墊，向外打開雙腿，練臀中肌。',
    'adductor|髖內收機|Hip Adduction Machine|Thigh Adductor|臀部|machine||sit|有座椅，雙腿內側靠墊，向內夾合|坐姿雙腿內側頂住護墊，向內夾合，練大腿內側。',
    'pull-through|滑輪拉繩髖伸展|Cable Pull Through|Pull Through|臀部|cable|大腿後側|stand|背對低處滑輪，繩索從雙腿之間穿過|背對滑輪彎腰，用臀部力量把髖部向前推起。',
    'step-up|槓鈴登階|Barbell Step Up|Barbell Step Ups|臀部|barbell|大腿前側|stand|面對高台，肩上扛槓鈴踏上去|單腳踏上高台，用臀腿力量站起來，再慢慢下來。',

    /* ---- 大腿前側 ---- */
    'squat|槓鈴深蹲|Barbell Squat|Barbell Squat|大腿前側|barbell|臀部,大腿後側|stand|深蹲架，槓鈴放在上背|槓鈴放上背，坐下去到大腿平行以下，再用腳掌踩地站起。',
    'leg-press|腿推機|Leg Press|Leg Press|大腿前側|machine|臀部,大腿後側|sit|斜躺的座椅，雙腳踩前方大踏板推|背貼椅背，雙腳踩踏板與肩同寬，彎曲再推出但不鎖死膝蓋。',
    'leg-ext|腿伸展機|Leg Extension|Leg Extensions|大腿前側|machine||sit|有座椅，腳踝壓在滾輪下向上伸直|坐姿腳踝壓在滾輪下，伸直膝蓋，頂點停一秒。',
    'goblet|高腳杯深蹲|Goblet Squat|Goblet Squat|大腿前側|dumbbell|臀部|stand|站姿雙手抱一顆啞鈴在胸前|雙手抱啞鈴在胸前，蹲到大腿平行以下。',
    'lunge|啞鈴弓步蹲|Dumbbell Lunge|Dumbbell Lunges|大腿前側|dumbbell|臀部,大腿後側|stand|站姿雙手持啞鈴，一腳向前跨步|向前跨一大步，後膝接近地面再站起。',
    'hack|哈克深蹲機|Hack Squat|Hack Squat|大腿前側|machine|臀部|stand|斜靠在斜板上，肩膀頂著墊子下蹲|背貼靠墊，雙腳踩踏板，下蹲再蹬起。',
    'smith-squat|史密斯機深蹲|Smith Machine Squat|Smith Machine Squat|大腿前側|machine|臀部|stand|槓鈴固定在上下滑動的軌道上|槓鈴放上背，雙腳略向前，深蹲到大腿平行。',
    'bw-squat|徒手深蹲|Bodyweight Squat|Bodyweight Squat|大腿前側|bodyweight|臀部|stand|不需器材|雙腳與肩同寬，蹲到大腿平行再站起。',
    'split-squat|啞鈴分腿蹲|Split Squat with Dumbbells|Split Squat with Dumbbells|大腿前側|dumbbell|臀部|stand|前後腳站開，雙手持啞鈴|前腳在前、後腳在後，垂直上下蹲。',
    'walking-lunge|槓鈴走路弓步|Barbell Walking Lunge|Barbell Walking Lunge|大腿前側|barbell|臀部|stand|肩上扛槓鈴向前走並交替弓步|扛槓鈴向前走，每一步都蹲成弓步。',

    /* ---- 大腿後側 ---- */
    'rdl|羅馬尼亞硬舉|Romanian Deadlift|Romanian Deadlift|大腿後側|barbell|臀部,背部|stand|站姿握槓鈴，髖部向後推|膝蓋微彎，髖部向後推，槓鈴沿著大腿下降到有拉伸感再站起。',
    'db-rdl|啞鈴羅馬尼亞硬舉|Dumbbell Romanian Deadlift|Romanian Deadlift With Dumbbells|大腿後側|dumbbell|臀部|stand|站姿雙手各持啞鈴，髖部向後推|與羅馬尼亞硬舉相同，改用啞鈴。',
    'seated-curl|坐姿腿彎舉機|Seated Leg Curl|Seated Leg Curl|大腿後側|machine||sit|有座椅，小腿後側壓在滾輪下向下彎|坐姿小腿壓在滾輪上，向下彎曲膝蓋。',
    'lying-curl|俯臥腿彎舉機|Lying Leg Curl|Lying Leg Curls|大腿後側|machine||lie|趴在長墊上，腳跟勾住滾輪向臀部彎|趴姿腳踝勾住滾輪，把腳跟拉向臀部。',
    'good-morning|早安體前屈|Good Morning|Good Morning|大腿後側|barbell|臀部,背部|stand|肩上扛槓鈴，髖部向後彎腰|背部打直，髖部向後推到上身接近水平再站起。',
    'sldl|直腿硬舉|Stiff-Legged Barbell Deadlift|Stiff-Legged Barbell Deadlift|大腿後側|barbell|臀部,背部|stand|站姿握槓鈴，雙腿幾乎伸直下放|腿近乎伸直，髖部向後推，槓鈴貼著腿下降。',

    /* ---- 小腿 ---- */
    'calf-raise|站姿提踵|Standing Calf Raise|Standing Calf Raises|小腿|machine||stand|站在腳踏板上，肩膀頂著墊子|前腳掌踩踏板，腳跟盡量向上提起再慢慢降低。',
    'seated-calf|坐姿提踵|Seated Calf Raise|Seated Calf Raise|小腿|machine||sit|有座椅，膝蓋上方壓著墊子，腳尖踩踏板|坐姿膝上方壓著墊子，用腳尖推起重量。',
    'leg-press-calf|腿推機提踵|Calf Press on Leg Press|Calf Press On The Leg Press Machine|小腿|machine||sit|在腿推機上只用腳尖推踏板|坐在腿推機，腳尖踩踏板下緣，用小腿推起。',
    'db-calf|啞鈴單腳提踵|Standing Dumbbell Calf Raise|Standing Dumbbell Calf Raise|小腿|dumbbell||stand|站姿持啞鈴，前腳掌踩在台階邊緣|前腳掌踩在台階上，慢慢放下腳跟再用力提起。',
    'donkey-calf|驢式提踵|Donkey Calf Raise|Donkey Calf Raises|小腿|bodyweight||stand|身體前傾，雙手撐住，用腳尖提踵|髖部前彎，前腳掌踩台階，提起腳跟。',

    /* ---- 全身／有氧 ---- */
    'mountain|登山者|Mountain Climber|Mountain Climbers|全身|bodyweight|腹部,肩膀|floor|雙手撐地，雙腳交替向胸口踢|伏地挺身姿勢，雙膝快速交替拉向胸口。',
    'kb-swing|壺鈴擺盪|Kettlebell Swing|One-Arm Kettlebell Swings|全身|other|臀部,大腿後側|stand|一顆有把手的鐵球（壺鈴）|用髖部爆發力把壺鈴盪到胸口高度。',
    'farmers|農夫走路|Farmer\'s Walk|Farmer\'s Walk|全身|other|背部,肩膀|stand|兩側各提一個重物行走|雙手各提重啞鈴或壺鈴，挺胸走路。',
    'battle-rope|戰繩|Battle Ropes|Battling Ropes|全身|other|肩膀|stand|一條很粗的繩子，固定在中間|雙手握繩兩端，交替甩動。',
    'rowing|划船機|Rowing Machine|Rowing, Stationary|全身|machine|背部,大腿前側|sit|有滑軌與座椅，腳踩踏板，拉把手向胸前|先蹬腿，再向後倒，最後拉把手到胸口，依序出力。',
    'bike|飛輪／腳踏車|Stationary Bike|Bicycling, Stationary|全身|machine|大腿前側|sit|有座墊與踏板的固定式腳踏車|調整座墊高度後踩踏，可設定阻力。',
    'treadmill|跑步機|Treadmill|Running, Treadmill|全身|machine||stand|可移動的跑帶與前方操作面板|設定速度與坡度後行走或跑步。',
    'elliptical|橢圓機|Elliptical Trainer|Elliptical Trainer|全身|machine|大腿前側|stand|雙腳踩踏板，雙手握前後擺動的把手|雙手雙腳同時擺動，低衝擊有氧。',
    'clean-press|爆發上膊推舉|Clean and Press|Clean and Press|全身|barbell|肩膀,臀部|stand|從地上把槓鈴爆發拉到肩膀再推過頭|把槓鈴從地上拉到肩膀，接著推過頭頂。',
  ];

  WT.EX = ROWS.map((r) => {
    const f = r.split('|');
    return {
      id: f[0], zh: f[1], en: f[2], dbn: f[3], part: f[4], equip: f[5],
      sec: f[6] ? f[6].split(',') : [], posture: f[7], look: f[8], desc: f[9],
    };
  });
  WT.EX_MAP = {};
  WT.EX.forEach((e) => { WT.EX_MAP[e.id] = e; });
})();
