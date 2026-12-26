import {ui} from './interface.mjs'
import {world} from './world.mjs'

export function draw(row, Raster) {
  const program = row.path.startsWith('/textures/ui/') ? ui : world
  return program({...row,Raster})
}
