const plans = new Map([[604,[9,6,11,0]],[607,[13,4]]])
export const isLift = seed => plans.has(seed)
export const liftCounts = seed => plans.get(seed).slice()

export const liftEffects=`
    local function liftWorld(kind,serial,s)
        local x,y,z=plane:GetPositionXYZ(s)
        local dx,dy,dz=plane:GetBoneDirection(s)
        mark(kind,serial,s,x,y,z,dx,dy,dz)
    end
    local function liftBody(kind,serial)
        local x,y,z=plane:GetPositionXYZ()
        local q=plane:GetOrientation()
        local a,b,c=timing(plane.OpenAnim)
        local d,e,f=timing(plane.AnimManip)
        mark(kind,serial,x,y,z,q[4],q[1],q[2],q[3],a,b,c,d,e,f)
    end
    do
    local fx=import('/lua/defaultexplosions.lua')
    local original=fx.CreateDefaultHitExplosionAtBone
    fx.CreateDefaultHitExplosionAtBone=function(actor,name,scale,...)
        if actor==plane and not plane:BeenDestroyed() then
            local slot=-1
            for s=0,58 do
                if plane:GetBoneName(s)==name then slot=s break end
            end
            mark('effect',draw,name,slot,scale)
            liftBody('effectbody',draw)
            local ordered={}
            local u=slot
            while u>=0 do
                table.insert(ordered,1,u)
                u=parents[u+1]
            end
            for _,s in ipairs(ordered) do liftWorld('effectpoint',draw,s) end
        end
        return original(actor,name,scale,unpack(arg))
    end
    end
`

export const liftOccupancy=`
        if t>=100 and t<=136 then
            local x,y,z=plane:GetPositionXYZ()
            local q=plane:GetOrientation()
            mark('carrierbody',0,x,y,z,q[4],q[1],q[2],q[3])
            for _,s in ipairs({0,6,42,1,39}) do
                local a,b,c=plane:GetPositionXYZ(s)
                local d,e,f=plane:GetBoneDirection(s)
                mark('carrierpoint',0,s,a,b,c,d,e,f)
            end
        end`
