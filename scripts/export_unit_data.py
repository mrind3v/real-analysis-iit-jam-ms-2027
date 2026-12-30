# -*- coding: utf-8 -*-
"""Export verified Sequence & Series problem set verbatim into multi-unit JSON schema."""
import json
import os
import re
import sys

SCRATCH = "/Users/mrind3v/.gemini/antigravity/brain/1872fac3-9cf0-43ad-b3de-cbf36e14bdeb/scratch"
REPO_ROOT = "/Users/mrind3v/projects/IIT JAM MS/Problem Set/Sequence and Series/real-analysis-iit-jam-ms-2027"
DATA_DIR = os.path.join(REPO_ROOT, "src", "data")
os.makedirs(DATA_DIR, exist_ok=True)

sys.path.insert(0, SCRATCH)
sys.path.insert(0, os.path.join(SCRATCH, "enrich"))
from batch1 import BATCH_1
from batch2 import BATCH_2
from batch3 import BATCH_3
from patterns_rich import PATTERNS_RICH
from enrich_q01_q34 import ENRICH_1
from enrich_q35_q68 import ENRICH_2
from enrich_q69_q100 import ENRICH_3

ALL_Q = BATCH_1 + BATCH_2 + BATCH_3
ALL_ENRICH = {**ENRICH_1, **ENRICH_2, **ENRICH_3}

# Exact NAT notes + tolerances from build_deliverables.py
NAT_SPECS = {
    5:  (0.42, 0.41, 0.42, "round off to 2 decimal places", r"$5/12 \approx 0.4167$"),
    6:  (6, 6, 6, "answer in integer", r"Exact integer ($3 - (-3) = 6$)"),
    21: (0.25, 0.25, 0.25, "round off to 2 decimal places", r"Exact $1/4 = 0.25$"),
    24: (0.01, 0.01, 0.01, "round off to 2 decimal places", r"$e^{-9/2} \approx 0.0111$"),
    25: (4, 4, 4, "answer in integer", r"Exact integer ($4$)"),
    26: (0, 0, 0, "answer in integer", r"Exact integer ($0$)"),
    29: (2.48, 2.47, 2.49, "round off to 2 decimal places", r"$27/(4e) \approx 2.4832$"),
    31: (1, 1, 1, "answer in integer", r"Exact integer ($1$)"),
    35: (0.75, 0.75, 0.75, "round off to 2 decimal places", r"Exact $3/4 = 0.75$"),
    36: (1, 1, 1, "answer in integer", r"Exact integer ($1$)"),
    37: (8, 8, 8, "answer in integer", r"Exact integer ($3 + 5 = 8$)"),
    40: (4, 4, 4, "answer in integer", r"Exact integer ($4$)"),
    41: (1.83, 1.82, 1.84, "round off to 2 decimal places", r"$2\sqrt{2} - 1 \approx 1.8284$"),
    42: (4.33, 4.32, 4.34, "round off to 2 decimal places", r"$13/3 \approx 4.3333$"),
    44: (8.50, 8.50, 8.50, "round off to 2 decimal places", r"Exact $17/2 = 8.50$"),
    51: (2.56, 2.55, 2.57, "round off to 2 decimal places", r"$(1 + \sqrt{17})/2 \approx 2.5616$"),
    52: (6, 6, 6, "answer in integer", r"Exact integer ($6$)"),
    53: (4, 4, 4, "answer in integer", r"Exact integer ($4$)"),
    57: (18, 18, 18, "answer in integer", r"Exact integer ($21 - 3 = 18$)"),
    58: (4, 4, 4, "answer in integer", r"Exact integer ($4$)"),
    59: (5, 5, 5, "answer in integer", r"Exact integer ($6 + (-1) = 5$)"),
    68: (0, 0, 0, "answer in integer", r"Exact integer ($0$)"),
    70: (1.39, 1.38, 1.39, "round off to 2 decimal places", r"$\ln 4 \approx 1.3863$"),
    74: (2, 2, 2, "answer in integer", r"Exact integer ($2$)"),
    78: (2.48, 2.47, 2.49, "round off to 2 decimal places", r"$\frac{1}{2(\ln 2)^2} + \frac{1}{\ln 2} \approx 2.4834$"),
    84: (19, 19, 19, "answer in integer", r"Exact integer ($19$)"),
    91: (5.44, 5.43, 5.45, "round off to 2 decimal places", r"$2e \approx 5.4366$"),
    92: (2.12, 2.11, 2.13, "round off to 2 decimal places", r"$3/\sqrt{2} \approx 2.1213$"),
    98: (0.19, 0.18, 0.20, "round off to 2 decimal places", r"$1 + 2\ln(2/3) \approx 0.1891$"),
    99: (6, 6, 6, "answer in integer", r"Exact integer ($6$)"),
}

PATTERNS = [
    {
        "id": "P01",
        "title": "Range, Boundedness, sup/inf & GIF/Fractional Decomposition",
        "archetype": "Range, Boundedness, $\\sup/\\inf$ & GIF/Fractional Part",
        "verifiedPyqs": "Q35(18), Q45(20), Q71(25)",
        "notesRef": "§1, §2 ($n^{1/n}$), §3 Table",
        "shortcut": r"Bound vs $\sup$; $n^{1/n}$ peaks at $n=3$; decompose $x_n = k + \{x_n\}$ for GIF.",
        "spotItFast": r"Terms repeat, $n^{1/n}$, partial sums, $[f(n)]$, or $x_n/n \to c \ne 0$.",
        "topTrap": r"Upper bound $\ne \sup$; assuming $\sup/\inf$ attained; forgetting index shift or $n=1$ integer case.",
        "underRepresented": False,
    },
    {
        "id": "P02",
        "title": "Limit Points, limsup/liminf, BW & Subsequences (Cover + Link)",
        "archetype": "Limit Points, $\\limsup/\\liminf$, BW & Subsequences",
        "verifiedPyqs": "Q22(15), Q48(20), Q55(21), Q62(22)",
        "notesRef": "§3 (LP tree, $\\overline{\\lim}/\\underline{\\lim}$), §4",
        "shortcut": r"Cover $+$ Link rule; BW guarantees limit in $[a,b]$; $\overline{\lim}(x+y) \le \overline{\lim}x + \overline{\lim}y$.",
        "spotItFast": r"Periodic trig, $\text{mod } m$ indices, or triples like $a_{2n}, a_{2n-1}, a_{kn}$.",
        "topTrap": r"Missing link (counterexample $(-1)^n$); unbounded seq with unique finite LP; boundary escape from $(0,1)$.",
        "underRepresented": True,
    },
    {
        "id": "P03",
        "title": "Algebra of Limits, max/min, Composition & Sequence Implications",
        "archetype": "Algebra of Limits, $\\max/\\min$, Composition & Implications",
        "verifiedPyqs": "Q8b(09), Q17(13), Q30(17), Q34(18), Q39(19), Q55(21)",
        "notesRef": "§3 (Algebra, $|u_n|$, strict ineq)",
        "shortcut": r"$\max(a,b) = \frac{a+b+|a-b|}{2}$; $u_n \pm v_n$ trick; continuous $g$ preserves limits.",
        "spotItFast": r"$a_n + b_n$, $a_n/b_n$, $\max/\min$, $f(x_n)$, or $|x_n|$ with positivity hypothesis.",
        "topTrap": r"$b_n \to 0$ in quotient; strict $<$ weakens to $\le$; $x_n^2 \to l^2 \not\Rightarrow x_n$ converges.",
        "underRepresented": False,
    },
    {
        "id": "P04",
        "title": "Cauchy Sequences, Completeness & Contractive Sequences",
        "archetype": "Cauchy Sequences, Completeness & Contractive Sequences",
        "verifiedPyqs": "Q2(06), Q8a(09), Q59(22), Q66(24)",
        "notesRef": "§4 (Cauchy, harmonic, contractive)",
        "shortcut": r"Contractive $c < 1 \Rightarrow$ Cauchy $\iff$ conv in $\mathbb{R}$; $\sum |x_{n+1}-x_n| < \infty \Rightarrow$ Cauchy.",
        "spotItFast": r"$|x_{n+2}-x_{n+1}| \le c|x_{n+1}-x_n|$, $|x_m-x_n|$, or incomplete sets $(0,1), \mathbb{Q}$.",
        "topTrap": r"Consecutive gap $\to 0$ (or $n|x_{n+1}-x_n| \to 0$) is NOT Cauchy; $c$ must be fixed and $<1$.",
        "underRepresented": True,
    },
    {
        "id": "P05",
        "title": "Standard Limits, Indeterminate Forms & 2nd-Order Taylor",
        "archetype": "Standard Limits, Indeterminate Forms & 2nd-Order Taylor",
        "verifiedPyqs": "Q3(07), Q13(11), Q14(12), Q18(13), Q27(17), Q33(18), Q44(19), Q49(20), Q58(21), Q70(24)",
        "notesRef": "§5 (7 forms, $1^0=1$, expansions)",
        "shortcut": r"$f^g \to e^{\lim(f-1)g}$; expand $\ln(1+x), \sin x, \cos x, e^x$ to 2nd/3rd order; rationalise.",
        "spotItFast": r"$1^\infty$, $1^0$, $n(\cdots)$, $e^{-cn}(1+c/n)^{n^2}$, or $\infty - \infty$ differences.",
        "topTrap": r"Treating $1^0$ as indeterminate; stopping $(1+c/n)^n$ at 1st order (dropping $-\frac{c^2}{2n}$ term!).",
        "underRepresented": False,
    },
    {
        "id": "P06",
        "title": "Ratio/Root Theorems, Cauchy 1st/2nd/3rd, Stolz–Cesàro & Stirling",
        "archetype": "Ratio/Root Thms, Cauchy 1st/2nd/3rd, Stolz–Cesàro & Stirling",
        "verifiedPyqs": "Q17(13), Q21(14), Q41(19), Q50(21)",
        "notesRef": "§5 (Stirling), §6 (Ratio/Root, Cauchy 1–3, diff)",
        "shortcut": r"$\frac{x_{n+1}}{x_n} \to l \Rightarrow x_n^{1/n} \to l$; $\lim(x_{n+1}-x_n)=l \Rightarrow \lim \frac{x_n}{n}=l$; Stirling.",
        "spotItFast": r"$(\cdots)^{1/n}$ with factorials/products; $\frac{x_1+\dots+x_n}{n}$; reverse-index convolution sum.",
        "topTrap": r"Denominator $n^2$ vs $n$ in Cauchy 1st; assuming the converse of Cauchy 2nd or Stolz–Cesàro holds.",
        "underRepresented": True,
    },
    {
        "id": "P07",
        "title": "Sandwich (Squeeze), GIF/LIF Sums, Dominant Base & Companion Products",
        "archetype": "Sandwich (Squeeze), GIF/LIF Sums, Dominant Base & Companion",
        "verifiedPyqs": "Q18(13), Q41(19), Q56(21)",
        "notesRef": "§6 (Squeeze tricks, Riemann lookalike trap)",
        "shortcut": r"$y-1 < [y] \le y$; factor dominant base; $u_n^2 < u_n v_n$ telescoping companion.",
        "spotItFast": r"$[kx]$, $\sin n/\cos n$, $(a^n+b^n)^{1/n}$, $\frac{1\cdot 3\cdots(2n-1)}{2\cdot 4\cdots(2n)}$, or $\frac{n}{n^2+k}$.",
        "topTrap": r"Mistaking $\frac{n}{n^2+k}$ ($k/n^2$) for a Riemann sum; confusing $(n!)^{1/n^2}\to 1$ with $(n!)^{1/n}\to\infty$.",
        "underRepresented": True,
    },
    {
        "id": "P08",
        "title": "Riemann Sum Limits & Binomial/Combinatorial Limits",
        "archetype": "Riemann Sum Limits & Binomial/Combinatorial Limits",
        "verifiedPyqs": "Q43(19), Q50(21), Q51(21), Q57(21), Q60(22)",
        "notesRef": "§6 (Riemann sum), §5 (Stirling)",
        "shortcut": r"$\frac{1}{n}\sum f(\frac{k}{n}) \to \int_0^1 f$; binomial symmetry / Poisson limit for $\binom{n}{k}p^k(1-p)^{n-k}$.",
        "spotItFast": r"$\sum_{k=1}^{an} \frac{1}{n} f(k/n)$; $\binom{2n}{k}/4^n$; or $\binom{n}{k} c^k (n-c)^{n-k}/n^n$.",
        "topTrap": r"Wrong upper limit of integral ($2n$ means $\int_0^2$); assuming middle term $\binom{2n}{n}/4^n \not\to 0$.",
        "underRepresented": False,
    },
    {
        "id": "P09",
        "title": "Monotone Recursive Sequences (Linear, Radical, Rational, Heron/AM–GM)",
        "archetype": "Monotone Recursive Sequences (Linear, Radical, Rational, Heron)",
        "verifiedPyqs": "Q6a(08), Q28(17), Q32(18), Q37(18), Q54(21), Q63(23), Q72(25)",
        "notesRef": "§7 (Method 1, AM–GM, $l=f(l)$ trap)",
        "shortcut": r"Prove monotonicity + bound FIRST; then solve $l = f(l)$; use AM–GM for $a(x + b/x)$.",
        "spotItFast": r"$x_{n+1} = f(x_n)$ with initial seed $x_1$ given.",
        "topTrap": r"Solving $l=f(l)$ before checking real roots/convergence; negative seed $x_1 < 0$; factor $a \ne \frac{1}{2}$ in Heron.",
        "underRepresented": False,
    },
    {
        "id": "P10",
        "title": "Oscillating/Contractive, 2-Step Linear/GM & Coupled Recursions",
        "archetype": "Oscillating/Contractive, 2-Step Linear/GM & Coupled Recursions",
        "verifiedPyqs": "Q2(06), Q16(12), Q46(20)",
        "notesRef": "§4 (Contractive), §7 (Method 2 diffs, AM/GM mean, coupled)",
        "shortcut": r"$x_{n+2} = \frac{x_n+x_{n+1}}{2} \to \frac{x_1+2x_2}{3}$; GM via $\ln$; $d_n = a_n - a_{n-1}$.",
        "spotItFast": r"$x_{n+2}$ depends on $x_{n+1}, x_n$; $l=f(l)$ collapses to $0=0$; coupled $(a_n, b_n)$ pair.",
        "topTrap": r"Using $\frac{x_1+x_2}{2}$ instead of weighted $\frac{x_1+2x_2}{3}$; testing monotonicity on oscillating recursions.",
        "underRepresented": False,
    },
    {
        "id": "P11",
        "title": "Series Basics, nth-Term Test, Telescoping & Exact Sums (GP/AGP/e^x)",
        "archetype": "Series Basics, $n$th-Term, Telescoping & Exact Sums (GP/AGP/$e^x$)",
        "verifiedPyqs": "Q9(10), Q11(11), Q12a(11), Q15(12), Q26(16), Q27(17), Q31(17), Q38(18), Q40(19), Q65(23)",
        "notesRef": "§8 (SOPS, $n$th term, GP, $p$-series, telescopic)",
        "shortcut": r"Check $x_n \to 0$ first; $\sum(a_n - a_{n+1}) = a_1 - l$; AGP $\frac{a}{1-r} + \frac{dr}{(1-r)^2}$.",
        "spotItFast": r"Partial fractions; $\sum(f(n+1)-f(n))$; $\sum \frac{P(n)}{n!}$; or $k\cdot r^k$.",
        "topTrap": r"Gap-2 telescoping leaves 2 initial terms; wrong start index ($n=3$ vs $n=1$); $x_n \to 0$ assumed sufficient.",
        "underRepresented": False,
    },
    {
        "id": "P12",
        "title": "DCT, LCT, Standard-Limit Asymptotics & Parametric Thresholds",
        "archetype": "DCT, LCT, Std-Limit Asymptotics & Parametric Thresholds",
        "verifiedPyqs": "Q5(08), Q10(10), Q11(11), Q12b(11), Q20(14), Q24(16), Q47(20), Q67(24)",
        "notesRef": "§9 (DCT, wrong-dir trap, LCT, $a^3-b^3$)",
        "shortcut": r"Keep dominant power; use $\sin\frac{1}{n} \sim \frac{1}{n}$, $1-\cos\frac{1}{n} \sim \frac{1}{2n^2}$, $\ln(1+\frac{1}{n}) \sim \frac{1}{n}$.",
        "spotItFast": r"$\frac{\sqrt{n+1}-\sqrt{n}}{n^\alpha}$, $(n^3+c)^{1/3}-n$, trig/exp of $1/n$, or paired $\frac{1}{x-n}+\frac{1}{x+n}$.",
        "topTrap": r"Comparing in wrong direction; $1/n^{1+1/n}$ is NOT a fixed $p > 1$; strict vs weak boundary $\alpha = 1/2$.",
        "underRepresented": False,
    },
    {
        "id": "P13",
        "title": "Ratio/Root (limsup), Stirling Tie-Breakers & Piecewise/Recursive Series",
        "archetype": "Ratio/Root ($\\limsup$), Stirling Tie-Breaker & Piecewise/Recursive",
        "verifiedPyqs": "Q1(06), Q6b(08), Q7(09), Q25(16), Q29(17), Q64(23), Q68(24)",
        "notesRef": "§5 (Stirling), §9 (Ratio/Root, piecewise)",
        "shortcut": r"$\limsup |a_n|^{1/n}$ handles piecewise; Stirling breaks Ratio $= 1$ ties.",
        "spotItFast": r"Factorials, $\binom{2n}{n}/4^n$, odd/even definitions, or $a_{n+1} = a_n \cdot r_n$.",
        "topTrap": r"Ratio limit DNE $\not\Rightarrow$ divergent; quitting when Ratio gives $L = 1$.",
        "underRepresented": True,
    },
    {
        "id": "P14",
        "title": "Cauchy's Condensation Test & Integral Test [Syllabus Gap / Under-Rep]",
        "archetype": "Cauchy's Condensation Test & Integral Test",
        "verifiedPyqs": "Q52D(21), Q21(14 implicit)",
        "notesRef": "§9 (Integral) + Critical Gap Card",
        "shortcut": r"For $a_n \downarrow 0$: $\sum a_n \text{ conv} \iff \sum 2^k a_{2^k} \text{ conv}$; $\int_k^\infty f(x)\,dx$ gives tail bounds.",
        "spotItFast": r"$\frac{1}{n(\ln n)^p}$, $\frac{1}{n\ln n(\ln\ln n)^p}$, $\frac{1}{(\ln n)^{\ln n}}$, or $\frac{\ln n}{n^p}$.",
        "topTrap": r"Forgetting non-increasing hypothesis $a_{n+1} \le a_n$; wrong start index causing $\ln 1 = 0$ or $\ln\ln 2 < 0$.",
        "underRepresented": True,
        "isSyllabusGap": True,
    },
    {
        "id": "P15",
        "title": "Alternating Series (Leibniz), Absolute vs Conditional & Log-Taylor",
        "archetype": "Alternating Series (Leibniz), Abs/Cond Conv & Log-Taylor",
        "verifiedPyqs": "Q4(07), Q19(13), Q25(16), Q52(21), Q61(22)",
        "notesRef": "§9 (AST, hidden $(-1)^n$, abs/cond, $\ln(1+(-1)^n/n)$)",
        "shortcut": r"Check abs conv first; then $b_n \downarrow 0$; expand $\ln(1+u) = u - \frac{u^2}{2} + \dots$.",
        "spotItFast": r"$(-1)^n$, $\cos(n\pi)$, $\sin\frac{(2n-1)\pi}{2}$, or $\ln\!\left(1 + \frac{(-1)^n}{n^p}\right)$.",
        "topTrap": r"Applying AST without monotonicity of $b_n$; stopping $\ln(1+\frac{(-1)^n}{n^p})$ at 1st term ($p \le \frac{1}{2}$ diverges!).",
        "underRepresented": True,
    },
    {
        "id": "P16",
        "title": "Abstract Series Implications & Counterexamples",
        "archetype": "Abstract Series Implications & Counterexamples",
        "verifiedPyqs": "Q1(06), Q19(13), Q23(15), Q36(18), Q42(19), Q52(21)",
        "notesRef": "§9 ($a_n < b_n$, $\sum g(|a_n|)$)",
        "shortcut": r"AM–GM $\sqrt{a_n a_{n+1}} \le \frac{a_n+a_{n+1}}{2}$; CS $\sum \frac{\sqrt{a_n}}{n^p}$ ($p > \frac{1}{2}$); test $a_n = \frac{1}{n(\ln n)^2}$.",
        "spotItFast": r"\"Given $\sum a_n$ converges, which statement is ALWAYS TRUE / FALSE?\"",
        "topTrap": r"Assuming $a_n > 0$ when omitted (signed counterexamples!); assuming $\sum a_n < \infty \Rightarrow n a_n \to 0$.",
        "underRepresented": False,
    },
    {
        "id": "P17",
        "title": "Power Series: Radius R, Gapped/Piecewise Coeffs & Interval Endpoints",
        "archetype": "Power Series: Radius $R$, Gapped/Piecewise Coeffs & Endpoints",
        "verifiedPyqs": "Q4(07), Q61C(22), Q69(24), Q73(25)",
        "notesRef": "§10 (4-step proc, endpoints, even powers)",
        "shortcut": r"$1/R = \limsup |c_n|^{1/n}$ (apply root to FULL term for gapped powers like $(x-a)^{2n}$ or $x^{n^2}$).",
        "spotItFast": r"$\sum c_n (x-a)^n$, $(x-a)^{2n}$, $x^{n^2}$, or $n! x^n / n^n$.",
        "topTrap": r"Forgetting the square root on $(x-a)^{2n}$; assuming symmetric endpoint convergence; picking $\liminf$ over $\limsup$.",
        "underRepresented": True,
    },
    {
        "id": "P18",
        "title": "Power Series: Exact Sums (Term-by-Term Diff/Int & Maclaurin)",
        "archetype": "Power Series: Exact Sums (Diff/Int & Maclaurin)",
        "verifiedPyqs": "Q38(18), Q53(21), Q65(23)",
        "notesRef": "§5 (Expansions), §10 (Term-by-term int)",
        "shortcut": r"Differentiate/integrate GP $\frac{1}{1-x}$; substitute into $\ln(1+x), e^x, \tan^{-1} x$ + endpoint convergence check.",
        "spotItFast": r"$\sum \frac{x^n}{n(n+1)}$, $\sum n^2 x^n$, $\sum \frac{(-1)^{k-1}}{k} x^k$, or $\sum \frac{(-1)^n x^{2n+1}}{2n+1}$.",
        "topTrap": r"Checking endpoint validity ($x=1$ vs $x=-1$); dropping the $+1$ or extra $x$ factor after integrating/differentiating.",
        "underRepresented": False,
    },
]

pat_map = {}
for p in PATTERNS:
    rich = PATTERNS_RICH[p["id"]]
    p["spotItFastPoints"] = rich["spotItFastPoints"]
    p["playbookSteps"] = rich["playbookSteps"]
    p["trapsList"] = rich["trapsList"]
    pat_map[p["id"]] = p

def parse_time_min(label: str) -> float:
    m = re.search(r"([0-9.]+)", label)
    return float(m.group(1)) if m else 2.0

def parse_option(opt_str: str):
    m = re.match(r"^\(([A-D])\)\s*(.*)$", opt_str, flags=re.DOTALL)
    if not m:
        raise ValueError(f"Unparseable option: {opt_str}")
    return {"key": m.group(1), "text": m.group(2)}

EXCLUDED_Q_NUMS = {17, 84}

problems = []
for q in ALL_Q:
    if q["num"] in EXCLUDED_Q_NUMS:
        continue
    pid = q["pattern"]
    pm = pat_map[pid]
    fmt = q["format"]
    diff = q["difficulty"]
    marks = 2 if (fmt == "MSQ" or diff in ("Exam-Standard", "Trap-Heavy")) else 1

    if fmt == "MCQ":
        ans = {"mcq": q["answer"].strip()}
    elif fmt == "MSQ":
        ans = {"msq": [s.strip() for s in q["answer"].split(",") if s.strip()]}
    elif fmt == "NAT":
        val, mn, mx, rrule, enote = NAT_SPECS[q["num"]]
        ans = {
            "nat": {
                "value": val,
                "display": q["answer"].strip(),
                "min": mn,
                "max": mx,
                "roundingRule": rrule,
                "exactNote": enote,
            }
        }
    else:
        raise ValueError(f"Unknown format: {fmt}")

    enrich = ALL_ENRICH[q["num"]]
    fast_steps = enrich["fastSteps"]
    standard_steps = enrich["standardSteps"]
    alt_approaches = enrich["alternativeApproaches"]
    mistake_points = enrich["commonMistakePoints"]

    def strip_md_bold(s: str) -> str:
        return s.replace("**", "")

    problems.append({
        "id": f"SS-Q{q['num']:03d}",
        "num": q["num"],
        "unitId": "sequence-and-series",
        "patternId": pid,
        "sourceTag": "PYQ-Style",
        "format": fmt,
        "difficulty": diff,
        "isHybrid": bool(q["hybrid"]),
        "targetTimeLabel": q["time"],
        "targetTimeMin": parse_time_min(q["time"]),
        "marks": marks,
        "stem": q["stem"],
        "options": [parse_option(o) for o in q["options"]],
        "answer": ans,
        "solution": " ".join(strip_md_bold(s) for s in fast_steps),
        "fastSteps": fast_steps,
        "standardSteps": standard_steps,
        "alternativeApproaches": alt_approaches,
        "commonMistake": " ".join(strip_md_bold(s) for s in mistake_points),
        "commonMistakePoints": mistake_points,
        "spotItFast": pm["spotItFast"],
        "patternShortcut": pm["shortcut"],
        "patternTrap": pm["topTrap"],
        "patternTraps": pm["trapsList"],
    })

dataset = {
    "schemaVersion": "1.0.0",
    "unit": {
        "id": "sequence-and-series",
        "code": "SEC-1",
        "title": "Sequence and Series of Real Numbers",
        "shortTitle": "Sequence & Series",
        "exam": "IIT JAM Mathematical Statistics (MS) 2027",
        "syllabusChecklist": [
            "Sequences of real numbers, their convergence, and limits",
            "Cauchy sequences and their convergence",
            "Monotonic sequences and their limits",
            "Limits of standard sequences",
            "Limit superior and limit inferior of sequences",
            "Infinite series and its convergence, and divergence",
            "Convergence of series with non-negative terms",
            "Tests for convergence and divergence: Comparison test, Limit comparison test, D'Alembert's ratio test, Cauchy's nth root test, Cauchy's condensation test, and Integral test",
            "Absolute convergence of series; Leibnitz's test for alternating series; Conditional convergence",
            "Convergence of power series and radius of convergence",
        ],
        "criticalGapCard": {
            "title": "Cauchy's Condensation Test (Absent from Short Notes v2)",
            "summary": "Explicitly named in the official JAM 2027 MS syllabus, has 0 explicit PYQs in 2006–2025, and is absent from seq-series-short-notes-v2.tex.",
            "statement": r"If $a_n \ge 0$ is monotonically non-increasing ($a_1 \ge a_2 \ge \cdots \ge 0$), then $\sum_{n=1}^{\infty} a_n$ converges $\iff \sum_{k=0}^{\infty} 2^k a_{2^k}$ converges.",
            "spotItFast": r"Terms containing $\ln n$, $\ln\ln n$, $\ln\ln\ln n$, or $n^{-p}(\ln n)^{-q}$ — replace $n \to 2^k$ and multiply by $2^k$.",
            "benchmarks": [
                r"$\sum \frac{1}{n^p}$ condenses to $\sum 2^{k(1-p)}$ (GP, converges $\iff p > 1$).",
                r"$\sum \frac{1}{n(\ln n)^p}$ condenses to $\sum \frac{1}{(k\ln 2)^p}$ ($p$-series, converges $\iff p > 1$).",
                r"$\sum \frac{1}{n\ln n(\ln\ln n)^p}$ condenses to $\sum \frac{1}{k(\ln k)^p}$ (converges $\iff p > 1$).",
            ],
            "trap": "The non-increasing hypothesis is mandatory. Without it, the test fails (e.g., $a_n = 0$ at powers of $2$ and $1/n$ elsewhere).",
            "drilledPatternId": "P14",
            "drilledRange": "Q75–Q79",
        },
        "pyqErrata": [
            r"PYQ Q41 [JAM(MS)-2019]: The uploaded PDF prints $(n^n+e^n)^{1/n}$ in the denominator — an OCR typo for $(\pi^n+e^n)^{1/n}$ (consistent with the official key $1/\pi$).",
            r"PYQ Q74 [JAM(MS)-2025]: Evaluates $\lim_{h\to 0}\frac{1}{\pi^2 h^2}[3f(1)-2f(1+h)-f(1-2h)]$ for $f(x)=x\sin(\frac{\pi}{2x})$, which belongs primarily to Section 2 (Differential Calculus).",
            r"PYQ Q20 [JAM(MS)-2014]: Option (A) prints 'converges to $\alpha>0$' (typo for 'converges for $\alpha>0$').",
        ],
        "underRepresentedSummary": [
            {
                "area": "Cauchy's Condensation Test",
                "pyqCount": "0 explicit",
                "riskReason": "Named verbatim in syllabus; absent from Short Notes v2",
                "drilledIn": "P14 (Q75–Q79)",
                "patternId": "P14",
            },
            {
                "area": "limsup/liminf & Subsequence Cover+Link",
                "pyqCount": "2 explicit",
                "riskReason": "Easy MSQ trap generator (unbounded with unique finite LP; missing link)",
                "drilledIn": "P02 (Q6–Q11)",
                "patternId": "P02",
            },
            {
                "area": "Cauchy in Incomplete Sets & Gap Traps",
                "pyqCount": "4 total",
                "riskReason": r"$(0,1)$, $\mathbb{Q}$, $n|x_{n+1}-x_n| \to 0$ vs $\sum |x_{n+1}-x_n| < \infty$",
                "drilledIn": "P04 (Q18–Q22)",
                "patternId": "P04",
            },
            {
                "area": "Integral Test & Log-Scale Series",
                "pyqCount": "1–2 implicit",
                "riskReason": "Named verbatim in syllabus; yields exact tail bounds for NAT/MSQ",
                "drilledIn": "P14 (Q75–Q79)",
                "patternId": "P14",
            },
            {
                "area": "Leibniz Non-Monotone & log-Taylor Threshold",
                "pyqCount": "0 non-monotone",
                "riskReason": r"Hidden $(-1)^n$ in trig; $p = 1/2$ threshold in $\ln\!\left(1 + \frac{(-1)^n}{n^p}\right)$",
                "drilledIn": "P15 (Q80–Q85)",
                "patternId": "P15",
            },
            {
                "area": "Power Series: Gapped, Piecewise & Endpoints",
                "pyqCount": "4 (recent surge)",
                "riskReason": r"Rising trend (2021, 2022, 2024, 2025): $(x-a)^{2n}$, $x^{n^2}$, $\limsup |c_n|^{1/n}$",
                "drilledIn": "P17 (Q91–Q96)",
                "patternId": "P17",
            },
        ],
    },
    "patterns": PATTERNS,
    "problems": problems,
}

units_manifest = [
    {
        "id": "sequence-and-series",
        "code": "SEC-1",
        "title": "Sequence and Series of Real Numbers",
        "shortTitle": "Sequence & Series",
        "exam": "IIT JAM MS 2027",
        "problemCount": len(problems),
        "dataFile": "problems.json",
    }
]

with open(os.path.join(DATA_DIR, "problems.json"), "w", encoding="utf-8") as f:
    json.dump(dataset, f, ensure_ascii=False, indent=2)

with open(os.path.join(DATA_DIR, "units.json"), "w", encoding="utf-8") as f:
    json.dump(units_manifest, f, ensure_ascii=False, indent=2)

print(f"Exported {len(problems)} problems and {len(PATTERNS)} patterns to {DATA_DIR}")
