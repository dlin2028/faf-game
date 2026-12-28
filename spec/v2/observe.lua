     local function field(x)
       if x==nil then return '-' end
       return string.format('%.17g',x)
     end
     local socket={uel0301=19,ual0401=5,url0001=7,url0402=35}
     local function observe()
       for _,item in ipairs(actors) do
         local id,u=item[1],item[2]
         if socket[id] and not u:BeenDestroyed() then
           local anim=u.Animator
           local timer,rate,duration
           if anim then
             timer=anim:GetAnimationTime()
             rate=anim:GetRate()
             duration=anim:GetAnimationDuration()
           end
           local x,y,z=u:GetPositionXYZ()
           local pos=u:GetPosition(socket[id])
           local q=u:GetOrientation()
           local chains={uel0301={0,3,19},ual0401={0,2,5},url0001={0,2,7},url0402={0,1,10,35}}
           for _,k in ipairs(chains[id]) do
               local t=u:GetPosition(k)
               local a,b,c=u:GetBoneDirection(k)
               LOG('T190|'..id..'|'..GetGameTick()..'|'..k..'|'..field(t[1])..'|'..field(t[2])..'|'..field(t[3])..'|'..field(a)..'|'..field(b)..'|'..field(c))
           end
           LOG('M190|'..id..'|'..GetGameTick()..'|'..tostring(u:IsMoving())..'|'..u:GetCurrentLayer()..'|'..u:GetEntityId())
           for i=1,u:GetWeaponCount() do
               local w=u:GetWeapon(i)
               local a=w.AimControl or w.AimControlRight
               local on='-'
               if a and a.OnTarget then on=tostring(a:OnTarget()) end
               if a and a.GetHeadingPitch then
                   local h,p=a:GetHeadingPitch()
                   LOG('A190|'..id..'|'..GetGameTick()..'|'..i..'|'..field(h)..'|'..field(p))
               end
               LOG('W190|'..id..'|'..GetGameTick()..'|'..i..'|'..(w:GetBlueprint().Label or '-')..'|'..tostring(a~=nil)..'|'..tostring(w.WeaponAimIsEnabled)..'|'..tostring(w:GetCurrentTarget()~=nil)..'|'..on..'|'..tostring(w:CanFire()))
           end

           local vx,vy,vz=u:GetVelocity()
           LOG('V190|'..id..'|'..GetGameTick()..'|'..field(vx)..'|'..field(vy)..'|'..field(vz))
           if id=='url0402' and GetGameTick()==9 then
              for k=38,43 do
                 local p=u:GetPosition(k)
                 local gh=GetTerrainHeight(p[1],p[3])
                 local sh=GetSurfaceHeight(p[1],p[3])
                 LOG('F190|'..id..'|'..GetGameTick()..'|'..k..'|'..field(p[1])..'|'..field(p[2])..'|'..field(p[3])..'|'..field(gh)..'|'..field(sh))
              end
           end

           LOG('CLOCK|'..id..'|'..GetGameTick()..'|'..field(timer)..'|'..field(rate)..'|'..field(duration)..'|'..field(x)..'|'..field(y)..'|'..field(z)..'|'..field(q[1])..'|'..field(q[2])..'|'..field(q[3])..'|'..field(q[4])..'|'..field(pos[1])..'|'..field(pos[2])..'|'..field(pos[3])..'|')
         end
       end
     end
     ForkThread(function()
       while GetGameTick()<=60 do
         observe()
         WaitTicks(1)
       end
     end)
