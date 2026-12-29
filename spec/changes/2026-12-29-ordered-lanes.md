# T330 · Sixth ordered lane

In the interrupted engineer trial the reference reader publishes
ordered entry `x 2ff00000 4a62b77f9b75bab8` at completed state 222.
Its army view has the six counts `0 0 9 6 0 1`. Lane x is the
sixth counter. Keep the existing first five in c, u, e, n, d order.
Keep the seventh digest in the view. Count every ordered entry of
the six recognized types at its state, require equality against all
six counters and retain the row order through comparison. Use the
same checks when admitting the reference and when comparing either
reader. A missing x entry, a nonzero count without a row, an
unknown lane or unmatched row after the last view must fail. A
changed digest is a comparison failure. Never copy reference values
into a candidate. The lane's contents alone do not prove what
operation caused the difference.
