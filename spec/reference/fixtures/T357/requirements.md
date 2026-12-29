# T357 | UEL0301 sensor enhancement

Use an unenhanced UEL0301 support commander on the T305 flat field.
IssueScript takes two arguments, a live-unit list (one commander here)
and a command table with TaskName equal to EnhanceTask and Enhancement
equal to SensorRangeEnhancer. For removal replace only Enhancement with
SensorRangeEnhancerRemove. IssueScript returns no acknowledgement. Do
not grant the enhancement directly.

LCH is free initially. The installation requires 3000 work, 600 mass and
20000 energy. At rate 56 a nominal complete pass needs about 536 ticks.
The removal requires the installed enhancement and costs 0.1 work,
1 mass and 1 energy. A URB1301 nominally generates 2500 E/s and two
URB1302 supply 36 M/s while consuming 108 E/s. Use one active pair with
issue, partial progress, clear and stop, retry then removal. Keep the
idle pair fully funded with the same actors but issue no work.

Measure GetWorkProgress(), IsUnitState('Enhancing'), IsUnitState('Upgrading'),
HasEnhancement('SensorRangeEnhancer'), GetIntelRadius('Vision') and
GetIntelRadius('Omni'). Expected stat pairs are 26/16, 45/80, 26/16
at baseline, applied and removed. Script timing includes the actual task
startup and cleanup. Measure success and failure separately. A single
removal step can complete between two scheduled work samples.

Observe OnWorkBegin, OnWorkEnd, OnWorkFail and CreateEnhancement with
the receiver and requested enhancement string. Forward all arguments
and all returns, including the start decision. OnBuildProgress can
report previous and current progress on crossing 0.25, 0.50 or 0.75.
Do not require a threshold event from the interrupted attempt.
WorkingState handles completion. Record positive progress before
interrupt and prove a fresh attempt before scoring completion.

Source checks used the T306 registry, UEL0301 declaration and handler,
FAF 3840 Unit and CommandUnit work semantics, EnhanceTask and the
scfa-re script command, unit progress and intel-radius bindings.
Native event timing, callback reachability and actual state changes
remain empirical checks in these paired runs.
