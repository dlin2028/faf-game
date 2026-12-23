-- Local motion control. Initial deployment creates a time-driven animator.
-- After the first stop, the walking unit uses distance-driven playback.
function TypeClass:OnMotionHorzEventChange(now,old)
    if now=='Stopped' then
        if self.link then moho.manipulator_methods.Destroy(self.link) end
        self.link=nil
        self.hasStopped=true
    elseif old=='Stopped' then
        self.link=CreateAnimator(self,self.hasStopped or false)
        moho.AnimationManipulator.PlayAnim(self.link,'/units/measurement.sca',true)
        moho.AnimationManipulator.SetRate(self.link,motionRate)
    end
end
