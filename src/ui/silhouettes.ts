// Small atlas engravings. The same paths supply the ivory knockout and the
// printed colours, so roads disappear directly under the ink and nowhere else.
// A 100-unit drawing gives a 1.2–2 px outline at the normal map scales.
const navy='#1c3043',paper='#fff9ea',cream='#edd6ab',brass='#dca14a'
const blue='#6594a6',mist='#bad0d4',slate='#536e7e',brick='#bd6245'
const sage='#95b78a',green='#447f71',leaf='#cee09c'
const plates=new Map<string,Mark[]>()
type Mark={path:Path2D,fill:string,ink:string,width:number}

function engraving(name:string){
  const marks:Mark[]=[]
  function shape(d:string,fill=paper,width=3.6,ink=navy){
    marks.push({path:new Path2D(d),fill,ink,width})
  }
  const cut=(d:string,c=navy)=>shape(d,c,0)
  const line=(d:string,w=2.4,c=navy)=>shape(d,'',w,c)
  const dot=(x:number,y:number,r:number,c=navy,w=0,ink=navy)=>{
    shape(`M${x-r} ${y}a${r} ${r} 0 1 1 ${2*r} 0a${r} ${r} 0 1 1 ${-2*r} 0Z`,c,w,ink)
  }
  function row(x:number,y:number,n:number,gap:number,h:number,w=2.7,c=navy){
    let d=''
    for(let i=0;i<n;i++)d+=`M${x+gap*i} ${y}v${h}`
    line(d,w,c)
  }
  // Fine strokes are overprinted after each surface. Short, tapered runs
  // of parallel cuts can suggest tone without taking over at low zoom.
  function hatch(x:number,y:number,n:number,gap:number,span:number,rise:number,c=slate){
    let d=''
    for(let i=0;i<n;i++)d+=`M${x+i*gap} ${y}l${span} ${-rise}`
    line(d,1.2,c)
  }
  function water(y:number){
    line(`M12 ${y}h22m8 0h33m7 0h6M25 ${y+5}h17m14 0h9`,2.8,blue)
    line(`M38 ${y+9}h13m21 -4h6`,2.1,slate)
  }
  const base=(x:number,y:number)=>line(`M${x} ${y}H${100-x}`,4)
  switch(name){
    case 'Big Ben':
      // A foreshortened corner, stepped lantern and gilt clock surround.
      shape('M31 93V44L36 38L42 25V19L48 6L54 19V24L65 38L70 43V93Z',cream)
      cut('M60 42L68 45V92H60Z',brass)
      line('M60 43V92M31 76H70M31 86H70M31 62H70',2.4)
      row(36,65,4,6.4,27,2.2)
      row(63,65,2,4,26,1.3,slate)
      shape('M28 39H60L71 43V63L60 66H28Z',brass,3.1)
      cut('M60 40L69 43V62L60 65Z',slate)
      dot(44,52.5,12.2,paper,2.9)
      shape('M64 46Q69 48 68 54Q67 60 64 60Q61 57 61 51Q61 46 64 46Z',cream,1.9)
      line('M64 49V54L66 56',1.4)
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,u=Math.cos(a),v=Math.sin(a)
        line(`M${44+u*10.1} ${52.5+v*10.1}l${-u*1.5} ${-v*1.5}`,1.3)
      }
      line('M44 45V53L50 56',3)
      shape('M30 39L42 24H54L66 39ZM41 19L48 7L55 19Z',slate,2.7)
      line('M39 33L44 26M44 35L47 26',1.7,paper)
      line('M40 23H56M29 38V33M61 38V33M48 9V5',2.7)
      line('M45 20V23M50 20V23M51 28L56 36',1.6)
      dot(48,6,2.5,brass)
      base(25,93)
      break

    case 'Parliament':
      // Victoria Tower, the octagonal central spire and the river front.
      shape('M10 80V30L13 20L16 30H25L28 20L31 30V58H39L45 46L51 13L57 46L64 56H77V40L84 22L91 40V81Z',cream)
      shape('M30 60L37 47H74L77 60ZM45 46L51 12L57 46ZM77 39L84 20L91 39Z',slate,2.6)
      hatch(37,55,7,5,4,6,mist)
      line('M14 29V80M27 31V80M9 35H32M9 52H32M9 66H32M29 60H77M30 71H77M77 55H91M77 39V80',2.3)
      row(18,39,2,5,9,2)
      for(const x of [18,23,81,86])line(`M${x} 59v5m0 5v9`,2)
      row(39,63,6,6,15,2.1)
      dot(84,47,4.8,paper,2)
      line('M84 44V47L86 49M50 32L48 44',1.2)
      for(const x of [35,47,59,72])shape(`M${x-3} 79V59L${x} 50L${x+3} 59V79Z`,brass,2.3)
      base(6,81)
      water(86)
      break

    case 'Westminster Bridge':
      // Cast iron ribs with one of the triple gas standards in the foreground.
      shape('M6 72V51H94V72C83 52 66 53 56 76H44C34 53 17 52 6 72Z',sage)
      shape('M42 49H58L55 78H45Z',cream,3)
      line('M6 56H94M7 49H93M7 76Q26 47 41 75M59 75Q74 47 93 76',2.7,green)
      row(9,49,7,5,5,1.9)
      row(61,49,7,5,5,1.9)
      shape('M43 50L48 36H52L57 50Z',green,3)
      line('M50 39V23M32 32Q50 52 68 32',4)
      for(const x of [31,50,69]){
        const y=x===50?11:20
        shape(`M${x} ${y-4}l7 5 -3 11h-8l-3 -11Z`,brass,3)
        line(`M${x-5} ${y+1}h10`,1.9)
        dot(x,y+6,2.6,paper)
      }
      dot(50,39,4.6,brass,2.4)
      dot(50,62,4,brick,2)
      line('M8 62Q22 51 40 62M60 62Q78 51 92 62',1.25,cream)
      line('M50 59V64M48 61H52',1.3,paper)
      water(81)
      break

    case 'Westminster Abbey':
      shape('M16 88V29H32L50 17L68 29H84V88Z',paper)
      shape('M28 42L50 21L72 42Z',mist,3)
      line('M50 12V27M45 17H55',2.9)
      shape('M35 88V80Q35 69 50 63Q65 69 65 80V88Z',slate,2.8)
      line('M39 88V81Q39 73 50 68Q61 73 61 81V88',2.3,cream)
      line('M43 88V82Q43 77 50 72Q57 77 57 82V88M50 73V88',1.6)
      dot(50,51,11.6,blue,3)
      line('M50 42V60M41 51H59M44 45L56 57M44 57L56 45',1.9,paper)
      dot(50,51,3.7,brass,1.6)
      for(const x of [12,67]){
        shape(`M${x} 87V22l3 -14 3 14h9l3 -14 3 14V87Z`,paper,3.2)
        cut(`M${x+15} 24h5v61h-5Z`,cream)
        line(`M${x} 27h20m-20 20h20m-20 23h20`,2.6)
        row(x+7,33,2,6,10,3)
        row(x+7,53,2,6,12,2.5,slate)
        line(`M${x+3} 44V34l7 -5 7 5V44M${x+3} 50h14m-14 17h14`,1.3)
        hatch(x+5,25,3,4,2,3)
        cut(`M${x+6} 86V78q4 -10 9 0v8Z`)
      }
      base(7,89)
      break

    case 'London Eye':
      // The central spindle, rim bracing and glazed passenger capsules.
      dot(50,45,36,paper,3.3)
      dot(50,45,32,paper,2.5,blue)
      for(let i=0;i<32;i++){
        const t=i*Math.PI/16,x=Math.cos(t),y=Math.sin(t)
        line(`M${50-3*y} ${45+3*x}L${50+32*x} ${45+32*y}`,i%2?1.5:1.1,i%2?slate:blue)
        dot(50+37.5*x,45+37.5*y,2.45,i===22?brick:paper,2.1)
      }
      shape('M30 92L48 43H53L69 92H61L50 55L38 92Z',paper,3.4)
      dot(50,45,6,brick,3)
      base(19,93)
      break

    case 'Buckingham Palace':
      line('M50 16V41',3.1)
      shape('M50 15Q58 10 72 15L71 27Q60 22 50 26Z',navy,2.5)
      line('M52 16L70 25M52 24L70 16',1.8,paper)
      line('M51 20Q58 17 71 21M61 14L60 24',4.1,paper)
      line('M51 20Q58 17 71 21M61 14L60 24',2.45,brick)
      shape('M9 77V35H26V40H75V35H91V77Z',cream)
      cut('M12 43H88V73H12Z',paper)
      line('M9 43H91M9 60H91M9 71H91',2.5)
      for(const x of [14,72]){
        row(x,49,3,7,6,3.1)
        row(x,64,3,7,5)
      }
      shape('M31 73V42L50 31L69 42V73Z',paper,3)
      cut('M35 47H65V72H35Z',slate)
      row(37,46,5,6.5,25,3.5,paper)
      line('M29 43H71M32 60H68',3.1)
      hatch(12,40,4,3,2,3)
      hatch(77,40,4,3,2,3)
      dot(50,39,2.6,brass)
      shape('M10 85V68H17V79Q32 70 45 78V69H55V78Q68 70 83 79V68H90V85Z',navy,2.5)
      for(const x of [13.5,50,86.5])dot(x,68,4.1,brass,2.4)
      row(21,79,4,6,5,1.7,cream)
      row(61,79,4,6,5,1.7,cream)
      line('M13 76V84M50 76V84M87 76V84',2,brass)
      base(6,86)
      break

    case 'Trafalgar Square':
      // Nelson above the National Gallery portico, bracketed by fountains.
      shape('M11 75V53H29L50 39L71 53H89V75Z',paper,3)
      row(16,57,10,7.5,16,2.4,slate)
      line('M11 53H89M11 76H89',2.6)
      shape('M44 71L46 32H54L56 71Z',cream,3.6)
      line('M49 36L48 66',1.7,paper)
      line('M52 36L53 66',1.7,slate)
      shape('M40 26H60L56 34H44Z',brass,3)
      line('M46 29h8',1.7)
      cut('M44 25L46 17L45 12L49 10L48 8H46L50 5L54 8H52L51 11L54 12L56 16L54 17L52 14L53 24H51L49 17L48 24Z')
      line('M57 16L55 24M55 16H58M44 24H56',1.7)
      line('M46 15L49 13',1.2,cream)
      shape('M32 91V85H37V71L43 67H57L63 71V85H68V91Z',cream,3.5)
      cut('M42 74H58V84H42Z',slate)
      hatch(43,82,4,3,3,5,mist)
      for(const x of [20,80]){
        line(`M${x} 77q-2 -15 -9 -8M${x} 74q2 -13 10 -6`,4,paper)
        line(`M${x} 77q-2 -15 -9 -8M${x} 74q2 -13 10 -6`,2.6,blue)
        shape(`M${x-13} 74h26q-12 16 -26 0Z`,mist,3)
        line(`M${x} 80v6m-9 0h18`,3.8)
      }
      base(23,92)
      break
    case 'Piccadilly Circus':
      // Winged archer poised on one foot over the fountain.
      shape('M49 31Q54 20 49 8Q63 12 62 30Q72 10 94 13Q84 26 73 31L84 30Q73 42 53 40Z',green,3.2)
      line('M58 36Q71 23 86 17M64 36L75 33M56 30L55 18',2.1,leaf)
      line('M21 21Q10 36 26 54M7 43L34 36',2.9)
      line('M21 21L39 34L26 54',1.3,slate)
      cut('M6 43L12 37L14 45Z')
      shape('M43 27L36 33L19 36L21 40L41 36L45 34L53 46L47 60L40 62H53L60 49L75 53L88 45L80 45L74 48L62 42L54 30Z',navy,2.1)
      dot(41,23,6.1)
      cut('M36 21L32 26H38Z')
      line('M47 31L54 41L60 44M53 53L49 60',1.8,blue)
      shape('M32 62H68L61 69L55 72L60 82H72L79 90H21L28 82H40L45 72L39 69Z',green,3.5)
      line('M39 66H61M30 85H70',2.4,leaf)
      row(38,87,5,6,2,1.4,navy)
      dot(50,75,4.3,brass,2.1)
      base(13,92)
      break

    case "St Paul's":
      shape('M26 54C26 9 74 9 74 54Z',blue)
      cut('M51 20Q71 26 72 52H58Q59 28 51 20Z',slate)
      line('M50 22Q36 28 36 51M50 21V51M53 22Q64 29 64 51',2.1,paper)
      line('M49 23Q42 32 42 50M52 23Q57 32 57 50',1.4,navy)
      line('M50 6V16M46 10H54',2.8)
      shape('M44 23V17L50 13L56 17V23Z',brass,2.6)
      shape('M22 52H78V58H74V77H26V58H22Z',cream,3.2)
      line('M25 58H75',2.4)
      hatch(26,56,12,4,2,3)
      row(31,61,7,6.3,11,3)
      for(const x of [10,78]){
        shape(`M${x} 89V57l6 -11 6 11V89Z`,paper,2.7)
        line(`M${x+6} 44v6m-6 16h12m-6 6v10`,2.4)
        dot(x+6,60,2.5,slate)
      }
      shape('M23 90V76L50 64L77 76V90Z',paper,3)
      line('M22 77H78',3.2)
      row(29,79,7,7,10,3.4)
      dot(50,72,3,brass)
      base(6,91)
      break

    case 'Tate Modern':
      shape('M63 64L69 30L85 25L92 63Z',brick,3.2)
      line('M70 36L86 31M68 43L87 38M68 50L88 45',2.4)
      shape('M10 82V46H87V50H92V82Z',brick)
      shape('M13 46V39H85V47Z',mist,2.7)
      row(18,41,12,5.8,4,1.6,blue)
      cut('M13 53H87V76H13Z',navy)
      for(const x of [16,27,38,49,60,71,82]) {
        line(`M${x} 56v18`,5,brick)
        line(`M${x-2} 56v16`,1.9,cream)
      }
      line('M15 57H88M15 63H88M15 69H88',1.3)
      line('M10 78H92',1.6,cream)
      shape('M39 80L41 11L52 9L57 12L58 80Z',brick,3.5)
      cut('M51 12L55 14L56 79H51Z',navy)
      line('M45 16L44 69',2,cream)
      line('M41 15H55M42 72H56',2.7)
      line('M48 20V66M47 23H52M47 34H52M47 45H52M47 56H52M47 67H52',1.3,navy)
      base(6,82)
      water(87)
      break

    case 'City of London School':
      shape('M9 81V35H27V24H70V35H91V81Z',brick)
      shape('M28 34V18H72V34Z',cream)
      shape('M39 18Q50 -2 61 18Z',slate)
      row(35,22,6,6,9,3)
      for(const y of [42,56,70])row(16,y,9,8.5,8,4.5)
      shape('M35 81V65H65V81Z',cream)
      cut('M42 81V69H58V81Z')
      line('M50 69V81',2,paper)
      base(7,82)
      water(87)
      break

    case 'Millennium Bridge':
      // Strong vanishing point towards the tiny dome across the Thames.
      shape('M36 39V34C36 11 64 11 64 34V39Z',slate,2.9)
      line('M49 19Q42 24 42 34',2.2,paper)
      line('M50 8V18M46 11H54M46 17H54',3)
      shape('M34 47V34H66V47Z',cream,2.7)
      row(39,37,5,5.5,8,2.5)
      shape('M7 55V43H17V36H27V45H73V38H83V45H93V55Z',mist,2.8)
      row(13,48,4,6,5,2.2,slate)
      row(69,48,4,6,5,2.2,slate)
      line('M7 61H93M13 68H87M19 74H81',2.6,blue)
      shape('M43 45H57L86 88H14Z',paper,3)
      cut('M45 47H55L74 86H26Z',mist)
      line('M42 56H58M37 65H63M32 77H68',1.7,slate)
      line('M48 50L40 84M52 50L60 84',1.3,paper)
      line('M43 45L7 72M57 45L93 72',4)
      line('M7 72L14 88M93 72L86 88M18 64L23 76M82 64L77 76M29 56L32 63M71 56L68 63',3.6)
      line('M10 79L43 47M90 79L57 47',2.2,slate)
      break

    case 'The Shard':
      shape('M26 88L49 6L50 22L56 11L73 88Z',mist)
      cut('M29 86L48 18L46 86Z',blue)
      cut('M46 85L55 18L70 85Z',slate)
      line('M44 86L49 25M53 32L60 84',2.2,paper)
      line('M40 46L64 82M36 60L54 85',1.8,navy)
      line('M43 72L36 71M45 64L35 62M44 56L38 55M54 58L63 56M55 67L65 65M57 76L67 74',1.7,paper)
      line('M41 46L47 47M43 38L47 39M53 42L59 41M54 50L61 49M35 79L42 80',1.4,mist)
      shape('M11 87V70L25 66L26 78L38 80V87ZM66 88V76L78 72V61L88 57V88Z',cream,2.8)
      row(16,75,2,5,10,2)
      row(74,78,3,5,7,2)
      line('M12 39q5 -3 9 2q1 -6 8 -7M66 24q6 -2 8 3q4 -5 11 -3',2.8)
      base(7,89)
      break

    case 'Tower of London':
      // The four cupolas of the White Tower and a castellated curtain wall.
      for(const x of [29,71]){
        line(`M${x} 11v9`,2.9)
        shape(`M${x-6} 41V24q0 -6 6 -8q6 2 6 8v17Z`,cream,2.8)
        cut(`M${x-5} 25q5 -13 10 0Z`,slate)
      }
      shape('M17 80V38H23V32H29V38H36V32H42V38H49V32H55V38H62V32H68V38H82V80Z',paper,3.1)
      cut('M24 41H76V46H24Z',cream)
      hatch(29,45,10,4.4,2,4)
      for(const x of [36,50,64]){
        cut(`M${x-3} 57v-6q3 -8 6 0v6ZM${x-3} 69v-6q3 -8 6 0v6Z`)
      }
      for(const x of [19,81]){
        shape(`M${x-7} 77V33H${x+7}V77Z`,cream,2.9)
        shape(`M${x-9} 33q0 -9 9 -12q9 3 9 12Z`,slate,2.8)
        line(`M${x} 17v5m-7 16h14m-7 6v9m0 7v6`,2.8)
        line(`M${x-3} 30l3 -6m-4 18v24`,1.6,paper)
      }
      shape('M7 87V69H16V75H25V69H35V75H45V69H55V75H65V69H75V75H84V69H93V87Z',cream,3.6)
      cut('M43 87V83Q50 71 57 83V87Z')
      line('M13 80H22M24 84H34M65 84H74M78 80H87',1.8,slate)
      line('M11 84h6M30 80h6M61 80h6M80 84h9',1.3,brass)
      base(6,88)
      break

    case 'Tower Bridge':
      line('M6 58Q17 52 25 34M75 34Q83 52 94 58',3.8,slate)
      line('M6 62Q17 56 25 41M75 41Q83 56 94 62',2.2,blue)
      line('M7 61V71M14 56V71M86 56V71M93 61V71',2.3,blue)
      shape('M26 33H74V41H26Z',mist,3)
      line('M33 40L39 34L45 40L51 34L57 40L63 34L69 40',2.4,slate)
      dot(50,37,3.8,brass,1.8)
      shape('M6 69H94V76H72Q50 70 28 76H6Z',blue,3)
      hatch(40,73,7,3,2,3,paper)
      for(const x of [26,74]){
        shape(`M${x-9} 78V32L${x} 12l9 20V78Z`,cream,3.2)
        shape(`M${x-11} 33l3 -15 4 11 4 -19 4 19 4 -11 3 15Z`,slate,2.6)
        line(`M${x-9} 38h18m-18 15h18m-18 14h18`,2.5)
        row(x-4,42,3,4,6,2.1)
        row(x-3,57,2,6,6,2.6)
        shape(`M${x-13} 81l3 -10h20l3 10Z`,mist,3)
        line(`M${x-9} 76h13m-9 3h13`,1.3,slate)
        dot(x,10,2.5,brass)
      }
      water(86)
      break
    case 'Hyde Park':
      // A London plane tree, deckchair and two birds over the Serpentine.
      shape('M30 61Q12 66 13 51Q-1 44 14 31Q12 15 28 18Q40 3 52 18Q72 16 68 34Q83 49 62 53Q62 67 47 60Z',sage)
      cut('M15 48Q21 51 23 45Q30 50 37 44Q50 50 54 40Q69 42 68 36Q74 49 60 51Q60 63 47 58Q35 53 29 59Q17 61 15 48Z',green)
      line('M17 33Q15 24 27 24Q36 12 44 20M51 23Q59 21 60 28',3.8,leaf)
      line('M38 45L30 32M48 43L56 36M23 39L40 52',2.8)
      shape('M32 82L38 67L39 51L35 40L42 45L51 39L44 53L45 70L51 82Z',brass,3.1)
      line('M40 53V70L37 78',1.7,paper)
      line('M22 47l3 2m-6 2l3 2m35 -10l4 -3m-3 7l6 -4m-12 11l4 -3',1.7,leaf)
      line('M9 74H29M16 69H23M10 82H80M23 88H57',3,green)
      line('M75 22q5 -2 8 3q3 -7 10 -6',2.7)
      line('M61 63L88 83M58 84L84 65',3.7)
      shape('M56 69L73 66L81 46H92L83 72H61Z',brick,3.1)
      line('M86 50L79 68',2.7,paper)
      line('M76 56L86 58M75 61L85 63',1.2,navy)
      break

    case "St James's Park":
      // The resident white pelicans have a deep orange pouch.
      shape('M32 28Q30 12 43 11Q60 11 57 32C54 42 53 50 63 51L87 46Q75 57 90 68Q66 85 31 70Q19 62 31 53L44 47Q48 39 43 33L36 38Z',paper)
      cut('M36 67Q64 76 77 55Q78 64 85 67Q57 80 36 67Z',mist)
      shape('M40 56C53 47 62 62 77 54Q69 71 46 66Q34 65 40 56Z',cream,2.6)
      line('M47 59Q57 63 65 60M50 64Q62 67 69 63',1.6,slate)
      shape('M7 39L35 23L42 29Q38 50 7 39Z',brass,3.3)
      line('M11 38L38 30',2.1,brick)
      dot(42,20,3.4)
      dot(43,19,1,paper)
      line('M18 76Q17 56 13 52M18 76Q21 61 26 58M79 48L80 31M84 47L91 36',3,green)
      line('M13 53L11 48M80 33L80 28',4,brass)
      water(79)
      break

    case 'Hyde Park Corner':
      // Wellington Arch and the bronze quadriga in profile.
      shape('M17 87V41H83V87H63V67C63 47 37 47 37 67V87Z',cream)
      cut('M34 84V63Q34 50 50 50Q66 50 66 63V85H63V65C62 49 38 49 37 65V85Z',slate)
      shape('M14 43V33H86V43Z',paper,3.3)
      line('M16 49H84M15 83H35M65 83H85M14 88H36M64 88H86',3.1)
      for(const x of [21,68]){
        row(x,54,3,5,23,2.7,navy)
        row(x+2.5,54,2,5,23,1.7,paper)
      }
      row(22,37,9,7,2,2.1,brass)
      // The lead horses, the high wheel of the chariot and the winged
      // figure of Peace are slightly enlarged against the cornice.
      shape('M32 22L36 16L31 17L30 14L36 9L40 10L45 19L49 24L44 26L41 23Z',green,2.5)
      shape('M23 30L20 26L26 23L26 17L19 20L18 17L23 11L23 9L29 10L35 19Q43 16 47 22L46 28L51 32H46L41 26H34L34 32H30L27 26L24 27Z',green,2.6)
      shape('M48 22H60L62 16L57 8L66 12Q70 10 80 6Q78 15 69 19L72 23L68 31H57Z',green,2.6)
      dot(54,16,3.2)
      line('M54 18L56 22M53 18L42 16',2.2)
      dot(58,28,5.2,brass,2.6)
      line('M58 25V31M55 28H61',1.3)
      line('M28 15L32 21M39 14L42 19M75 10L67 16',1.6,leaf)
      line('M34 63Q35 49 50 49Q65 49 66 63',1.4,slate)
      base(9,90)
      break
  }
  return marks
}

export function monument(g:CanvasRenderingContext2D,name:string,x:number,y:number,size:number):void{
  if(!(size>0))return
  let marks=plates.get(name)
  if(!marks){
    marks=engraving(name)
    if(!marks.length)return
    plates.set(name,marks)
  }
  g.save()
  g.translate(x-size/2,y-size/2)
  g.scale(size/100,size/100)
  g.lineJoin=g.lineCap='round'
  g.setLineDash([])
  g.strokeStyle=paper
  for(const m of marks){
    g.lineWidth=m.width+5
    g.stroke(m.path)
  }
  for(const m of marks){
    if(m.fill){
      g.fillStyle=m.fill
      g.fill(m.path)
    }
    if(m.width){
      g.lineWidth=m.width
      g.strokeStyle=m.ink
      g.stroke(m.path)
    }
  }
  g.restore()
}
