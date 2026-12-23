-- Include the reference walking cycle only in the local motion test.
local movement=Ground.OnMotionHorzEventChange
function Ground:OnMotionHorzEventChange(now,old)
    movement(self,now,old)
    if self:GetUnitId()~='uel0106' then return end
    if now=='Stopped' and self.gait then
        moho.manipulator_methods.Destroy(self.gait)
        self.gait=nil
    elseif old=='Stopped' then
        self.gait=CreateAnimator(self,true)
        moho.AnimationManipulator.PlayAnim(self.gait,'/units/suspension.sca',true)
        moho.AnimationManipulator.SetRate(self.gait,walkRate)
    end
end
