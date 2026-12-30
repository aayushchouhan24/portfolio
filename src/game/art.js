// The names of all pictures of the block world, each with its layer. Blocks first, then things to carry, then skins.
import { TILE } from '../world/land.js'
import { ITEMS } from '../world/items.js'

const SKINS = 'none grain patched marks marks2 bow0 bow1 bow2 golem golemRust golemFace hoodie sleeve jeans shoe skin hair face haired zombie zombieFace rag boneSkin skull creeper creeperFace spider spiderFace slime slimeFace cow cowFace pig pigFace snout sheepFace hen henFace beak codSkin salmonSkin horn orb elytraSkin ironSkin leatherSkin diamondSkin ironTrim leatherTrim diamondTrim villager villagerFace nose robeFarmer robeSmith robeMason robeFletcher robeButcher pelt ender enderEye copper copperDark copperFace blank eyes beard aayushFace tenFace goldenSkin goldenTrim netheriteSkin netheriteTrim husk huskFace stray strayFace blaze blazeFace blazeStick magmaCube magmaFace wither witherFace lordFace lordPlate lordCape mooshroom mooshroomFace bobber robeFisher robeCleric robeLibrarian drowned drownedFace guardian guardianFace spike reefFish squid squidFace dolphin dolphinFace bear bearFace scale hide weave plume'.split(' ')
/** The layer of every picture, by name. */
export const ART = { ...TILE }
for (const name of [...Object.values(ITEMS).map(it => it.art).filter(Boolean), ...SKINS]) ART[name] ??= Object.keys(ART).length
/** Pixels from edge to edge, and how many pictures there are. */
export const N = 16, COUNT = Object.keys(ART).length
