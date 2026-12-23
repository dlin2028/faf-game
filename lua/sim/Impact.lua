-- Local wind pushes the fine ash away from the centre of the crater.
-- Sample a repeating, smoothly varying field once on the first shot.
local wind={}
for i=1,10 do
    wind[i]={}
    for j=1,10 do wind[i][j]=Random()*2-1 end
end
local function gust(x,z)
    local i,j=math.floor(x),math.floor(z)
    local a,b=math.mod(i,10)+1,math.mod(i+1,10)+1
    local c,d=math.mod(j,10)+1,math.mod(j+1,10)+1
    return ((1-x+i)*wind[a][c]+(x-i)*wind[b][c])*(1-z+j)
          +((1-x+i)*wind[a][d]+(x-i)*wind[b][d])*(z-j)
end
function Light(body,bone,size,life)
    CreateLightParticle(body,bone,body:GetArmy(),size,life,'arc_flare','arc_heat')
end
local lastX,lastZ=0,0
function Strike(body,kind,strength,radius,target)
    local p=body:GetPosition()
    local army=body:GetArmy()
    local roll=Random()
    local intensity=.8+.4*roll
    Light(body,-1,2.4*strength*intensity,5)
    Light(body,-1,.72*strength,15*intensity)
    if radius then
        local dx,dz=p[1]-lastX,p[3]-lastZ
        if roll<.1 or dx*dx+dz*dz>radius then
            lastX,lastZ=p[1],p[3]
            DamageArea(body,p,.75*radius,1,'TreeForce',false)
            if kind=='Terrain' or (target and target.GetCurrentLayer and target:GetCurrentLayer()=='Land') then
                local spread=radius*Random()
                local core=.75*radius+.2*spread
                CreateDecal(p,Random()*6.28,'Cinders/pit','','Albedo',core,core,
                    10+30*(radius+spread),8+8*(radius+spread),army)
            end
        end
    end
    if kind=='Water' or kind=='Shield' or kind=='Air' or kind=='UnitAir' or kind=='UnitUnderwater' then return end
    local yaw=Random()*math.pi*2
    local size=radius and 13+3*Random() or strength*(1+Random()*.8)
    local duration=Random(40,60)
    local a=gust(math.abs(p[1])/8,math.abs(p[3])/8)*math.pi
    local x,z=math.sin(a)*size*.26,math.cos(a)*size*.26
    CreateDecal(p,yaw,'Cinders/pit','','Albedo',size,size,300,duration,army)
    CreateDecal({p[1]+x,p[2],p[3]+z},a,'Cinders/ash','','Albedo',size,size*1.6,160,duration*.5,army)
end
