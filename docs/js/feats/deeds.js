/** 一隻鳥「現在是不是正在做某個動作」。大多直接看動作名稱，橫跨好幾個步驟的另外寫 */
const act = (...names) => b => names.includes(b.action?.name);
export const DEEDS = {
  worm: act('worm'), stab: act('stab'), upend: act('upend'), dustbath: act('dustbath'), hang: act('hang'), drum: act('drum'), headturn: act('headturn'), sweep: act('sweep'), flip: act('flip'), probe: act('probe'), fan: act('fan'), bow: act('bow'), court: act('court'),
  /** 俯衝、叼魚飛回、在枝頭甩打，整段都算 */
  plunge: b => b.action?.name === 'bash' || b.flying && b.dest?.kind === 'air' || !!b.props.fish?.visible,
  /** 從站上盆緣到甩乾都算 */
  bathe: b => !!b.bath && !b.flying && !b.leaving,
  headdown: b => b.trunkMode && !!b.dn,
  nap: act('hunch', 'sleep'),
  hover: b => !!b.hovering || b.action?.name === 'hover',
  dive: b => !!b.sub,
};
