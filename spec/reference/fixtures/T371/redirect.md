# T371 | URS0303 neutral missile-defense sphere

At weapon creation the missile-redirection controller makes one neutral
effect entity and attaches the entity root (selector -1) to the unit.
Use the first muzzle of the first rack on the weapon. On URS0303 this
is weapon 5, RedirectMissile. Both the turret's muzzle field and the
rack field say Zapper_Turret. The first ordered muzzle is instead
Zapper_Muzzle on 20. Its path is root 0 to turret 1 to muzzle 20.
Use the current post-controller transform of this path even with no
enemy selected. The sphere can change appearance on acquisition or
loss without changing the attachment. Its lifetime follows weapon
cleanup. There is no requirement to reproduce any visual resource.

The rule is a screened functional observation from the winning weapon
behavior and ordered 3840 declaration. The single neutral record in this
isolated actor trial is consistent with that role, timing and lifetime.
Attribution of its numeric ID is inferred from these independent
observations. No separate interception of engine attachment calls was
used. The external factory socket 19 has no group 284 track and is
separate from this mechanism.

## Evidence

Both fresh references use the same actor, native seed 9821, actor seed
3840, stationary body and command ticks. Check redirect-pins.tsv against
the two T371 ordinary and instrumented reference recordings. The
comparison pins cover each complete entries stream, including any tail.
The isolated neutral entity subsequence agrees in both references and
in the matching full interventions.

* Creation c 5ff00000 and first update e 5ff00000 occur at 5. The
  ordinary and observed candidate match through state 13. The actor
  kill is at 14. An external factory-related unit is removed by this
  time while the neutral attachment persists.
* In each partial intervention the only changed neutral updates are
  the 191 consecutive e 5ff00000 records at 14 through 204 inclusive.
  Creation, the preceding poses and deletion at 205 agree. Wreckage
  occurs at script tick 204 and the actor is absent at 206. See
  redirect-events.tsv for selected actual hashes. All 202 neutral
  records agree with the references in each full arm.
* Group 284 is loaded once in each reference. The partial observed
  layer restores 0 and the eight additional channels reached by the
  sampled sink helper. It leaves the differing signed channel at 1
  and omits the channel at 20. Both are moving. The full layer restores
  every group 284 track, including both. The comparison by itself
  does not isolate either child independently. A future minimal
  intervention can add 1 and 20 to the observed layer. Include the
  separate neutral entry comparison even when helper markers match.

## Numeric requirements

Use bindings.tsv, inputs.tsv and values.tsv for URS0303 group 284,
slots 0,1,20. The retained units.nx2 model uses scale 3dcccccd.
Keep 1001 keys, duration 42055555, after which the end pose holds.
The original and generated track indices differ on this path. Match
the model's selector before evaluating the signed transform.
redirect-stages.tsv computes the action contribution at four actual
script observations. It includes phase, scaled rest, delta, local,
parent and world under the recorded body for both variants. It uses
the observed rate 0.9190106987953186 and elapsed clock at each sample.
Apply V2 interpolation and binary32 relative composition as in T366.
These are exact action-only evaluations, before any independent weapon
aim. The probe did not sample this muzzle or the neutral entity's
final world pose directly. Do not infer an absolute XYZ from a hash
or identify the observation clock as a completed-state clock.

## Additional cases

redirect-owners.tsv reports the ordered one-based weapon/rack/muzzle and
zero-based numeric routes after checking 675 registrations and shared
creation behavior. URS0202 uses the same redirection family at 13.
URS0302 uses the same attachment rule independently on left 29 and
right 28 with separate beam weapons. Both T371 URS0302 references
show two neutral creations at state 5, 5ff00000 and 5ff00001. URB4201
is a stationary beam-defense case with the single muzzle on slot 3.
For a seeded follow-up exercise idle, acquisition, loss and destruction.
Check actual creation count and attachment motion in each. The
additional selectors are coverage candidates, without an established
unequal state from this comparison.
