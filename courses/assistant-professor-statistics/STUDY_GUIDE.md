# Assistant Professor - Statistics: study guide

- **Past papers analysed:** 2 (2021, 2024)
- **Past questions extracted:** 44
- **Syllabus:** http://www.keralapsc.gov.in/sites/default/files/2020-11/syllabus_statistics_asst_prof.pdf

## Exam pattern

Descriptive paper for Assistant Professor in Statistics (Collegiate Education). Questions span probability, distributions, estimation, testing, sampling, design of experiments, multivariate analysis, regression and stochastic processes, with short (2-5 mark) and long (10-15 mark) answers.

## How to use this guide

1. Study topics in the order below (most-asked first).
2. For each topic: read the points, close the page, write them from memory, then check (retrieval practice).
3. Redraw the mind map from memory; use the mnemonic for lists.
4. Revise each topic 1, 3, 7, 14 and 30 days after first study (spaced repetition). The schedule below does this for you.
5. Every 5th day, write timed answers to mixed past questions (interleaving + exam rehearsal).
See [METHOD.md](../../METHOD.md) for the science behind this.

## Official syllabus coverage

The PSC publishes a syllabus for this post (10 units). 9 of the 10 units have appeared in a past paper; **1 has not**, and is marked *not yet asked*. Study those too: an unasked unit is overdue, not exempt.

| # | Syllabus unit | Past questions | Notes in this guide |
|---|---|---|---|
| 1 | Probability Theory | 15 | Probability and limit theorems, Probability distributions |
| 2 | Statistical Estimation Theory | 5 | Estimation theory |
| 3 | Testing of hypothesis | 6 | Testing of hypotheses and non-parametric tests |
| 4 | Design of Experiments | 3 | Design of experiments |
| 5 | Sampling Theory | 5 | Sampling theory |
| 6 | Distribution Theory | 9 | Probability distributions |
| 7 | Multivariate Analysis | 3 | Multivariate analysis and linear models |
| 8 | Stochastic Process | 2 | Stochastic processes |
| 9 | Regression Analysis | 3 | Multivariate analysis and linear models |
| 10 | Mathematical Methods for Statistics | *not yet asked* | Statistics: mathematical methods |

## Topics ranked by past-paper weight

| Rank | Topic | Questions | Marks |
|---|---|---|---|
| 1 | Probability distributions | 9 | 37 |
| 2 | Probability and limit theorems | 6 | 31 |
| 3 | Testing of hypotheses and non-parametric tests | 6 | 28 |
| 4 | Estimation theory | 5 | 24 |
| 5 | Sampling theory | 5 | 22 |
| 6 | Design of experiments | 3 | 12 |
| 7 | Multivariate analysis and linear models | 3 | 9 |
| 8 | Stochastic processes | 2 | 7 |
| 9 | Statistics: mathematical methods | 0 | 0 |
| 10 | Other / unmapped | 5 | 18 |

## 1. Probability distributions

### Key points

- Binomial: mean np, variance npq; Poisson: mean = variance = λ; Normal: symmetric, mean = median = mode.
- Exponential family: f(x;θ) = h(x)exp{η(θ)T(x) − A(θ)}; binomial, Poisson, normal, gamma belong; T(x) is sufficient.
- Weibull f(x)=(k/λ)(x/λ)^{k−1}e^{−(x/λ)^k}; mean λΓ(1+1/k); used in reliability.
- A valid pdf: f(x) ≥ 0 and ∫f = 1 – check both for 'is this a pdf' questions.

### Mnemonic

> Which distribution to reach for - Binomial for a fixed number of trials, Poisson for rare events in a fixed interval (mean equals variance), Normal for sums and averages by the central limit theorem, Exponential for waiting times (memoryless), Geometric for the trial of the first success.

### Mind map

```mermaid
mindmap
  root((Probability distributions))
    Discrete
      binomial
      Poisson
      geometric
    Continuous
      normal
      exponential
      gamma
      Weibull
    Multivariate
      joint
      marginal
      conditional
```

### Past questions (practice)

- [2024] If Xj and X2 are two independent random variables with X; follows Binomial (nj, 2) for i=1, 2. Find the distribution of X2-X1+” (4 marks)
- [2024] Carry out the distinction between Poisson, pure birth and birth- death processes.  Aa (6 marks)
- [2021] Show that Binomial distribution belongs to the exponential family of distributions (3 marks)
- [2021] S 5S. Define Binomial distribution. Find its mean and variance (3 marks)
- [2021] otherwise is ap.d.f. 7. Define Hotelling’s T?-statistics (3 marks)
- [2021] Let X,, X,, .... X, be a random sample from a population having uniform distribution in the interval (u-v3 o, n+V3 0). Find the estimators of u and o by the method of moments (4 marks)
- [2021] Define Weibull distribution. Find its mean and variance (4 marks)
- [2021] og Derive the confidence interval for the difference of means of two normal populations, based on small samples of sizes n, and n, taken from the populations by assuming the variances of the populations are same (5 marks)
- [2021] ന്‌ a) Define joint, marginal and conditional p.d.f. of multivariate distributions. b) What is lack of memory property ? Give discrete and continuous distributions having lack of memory property. c) Define multivariate normal distribution. : (5 marks)

## 2. Probability and limit theorems

### Key points

- Axioms (Kolmogorov): P(A) ≥ 0, P(S) = 1, countable additivity; conditional probability and Bayes' theorem.
- Modes of convergence: almost sure ⇒ in probability ⇒ in distribution; in r-th mean ⇒ in probability.
- PGF G(s)=E(s^X) for non-negative integers; MGF M(t)=E(e^{tX}); characteristic function φ(t)=E(e^{itX}) always exists and determines the distribution.
- Chebyshev: P(|X−μ| ≥ kσ) ≤ 1/k²; WLLN (Khinchin, iid with finite mean); CLT (Lindeberg–Lévy, iid finite variance).

### Mnemonic

> Convergence ladder 'A-P-D': Almost sure → Probability → Distribution.

### Mind map

```mermaid
mindmap
  root((Probability and limit theorems))
    Basics
      axioms
      conditional
      Bayes
    Tools
      PGF
      MGF
      characteristic function
    Limits
      Chebyshev
      WLLN
      CLT
      convergence modes
```

### Past questions (practice)

- [2024] Discuss convergence in probability, convergence in distribution and convergence in Mean and their relationships (6 marks)
- [2024] Explain and compare the fundamental concepts and properties of probability generating functions, moment generating functions and characteristics functions in the context of probability theory and statistical analysis (6 marks)
- [2024] Let X and 7 are two independent N (0,1) random variables. Obtain the distribution of W= (6 marks)
- [2024] In a logistic Regression model the odds ratio can be interpreted as the estimated increase in the probability of success associated with a one unit change in the value of the predictor variable. Prove (6 marks)
- [2021] A point is chosen at random inside a circle. Find the probability that the point is more close to the “centre of the circle than the circumference of the circle (3 marks)
- [2021] If Xisa random variable with mean (4 marks)

## 3. Testing of hypotheses and non-parametric tests

### Key points

- Type I error α (reject true H0), Type II β; power = 1 − β.
- Neyman–Pearson lemma: best critical region where L1/L0 > k for simple vs simple hypotheses.
- SPRT (Wald): continue while B < Λn < A, with A ≈ (1−β)/α and B ≈ β/(1−α).
- Non-parametric: sign test, Wilcoxon signed-rank (T+, T−), Mann–Whitney U, Kruskal–Wallis, run test – no normality assumption.

### Mnemonic

> NP lemma: 'Likelihood Ratio Large → Reject'.

### Mind map

```mermaid
mindmap
  root((Testing of hypotheses and non-parametric tests))
    Theory
      errors
      power
      NP lemma
      LRT
    Sequential
      SPRT
      OC and ASN
    Non-parametric
      sign
      Wilcoxon
      Mann–Whitney
```

### Past questions (practice)

- [2024] Describe Mann- Whitney U test (4 marks)
- [2024] Find the best critical region to test the null Hy :@ =0 against the alternate H,: 0 =1 fora (6 marks)
- [2024] Derive the test statistic for testing the significance of the difference of proportions of a certain attribute of two populations, when the sample size is large (6 marks)
- [2021] inorder to test whether a coin is perfect, it is tossed 5 times. The null hypothesis of perfectness is rejected if and only if more than 4 heads are obtained. Find the probability of type | error (3 marks)
- [2021] Given H,: Median = 5. Compute T’, T-and T for the following observations : 6, 10, 3, 5, 2, 12 (4 marks)
- [2021] Let X have the distribution f(x, A) = (1 — A} x 0, 1;0< <1. Construct the SPRT for testing H,: A= A, against H,: A= i: (5 marks)

## 4. Estimation theory

### Key points

- Unbiased: E(T)=θ; sample variance with divisor n−1 is unbiased for σ².
- Sufficiency: factorisation theorem f(x;θ)=g(T,θ)h(x); minimal sufficient = function of every other sufficient statistic.
- Fisher information I(θ)=E[(∂logf/∂θ)²]; Cramér–Rao lower bound Var(T) ≥ 1/(nI(θ)).
- Rao–Blackwell and Lehmann–Scheffé give the UMVUE; MLE is consistent, asymptotically normal and efficient.

### Mnemonic

> Good estimator 'CUES' = Consistent, Unbiased, Efficient, Sufficient.

### Mind map

```mermaid
mindmap
  root((Estimation theory))
    Properties
      unbiased
      consistent
      efficient
      sufficient
    Methods
      MLE
      moments
      least squares
    Bounds
      Fisher information
      Cramér–Rao
      UMVUE
```

### Past questions (practice)

- [2024] Define sufficiency and minimal sufficiency, and explain their significance in the context of estimation. Provide examples to illustrate how sufficiency is determined and how it influences the selection of estimators (6 marks)
- [2024] Define Fisher information, discuss its role in quantifying the amount of information in a sample, and explain how it relates to the Cramer- Rao inequality (6 marks)
- [2024] The least square estimator fo is an unbiased estimator of the model parameter fo in fitted regression model. Prove  oe (4 marks)
- [2021] ക്ക്‌ 9. S.T. sample variance is an unbiased estimate of the population variance (3 marks)
- [2021] n the general linear model Y = XB+U, with usual notations and if U follows N, (0, 0°, |,), derive an unbiased estimator for (5 marks)

## 5. Sampling theory

### Key points

- SRSWOR: Var(ȳ) = (1−f)S²/n with f = n/N; proportion p̂ has Var = (N−n)PQ/((N−1)n).
- Stratified sampling: proportional (n_h ∝ N_h) and Neyman (n_h ∝ N_h S_h) allocation.
- Systematic sampling (N = nk): pick a random start then every k-th unit; efficient when ordering is linear but bad with periodicity.
- Random (probability) sampling allows error estimation; non-random (judgement, quota, convenience) does not.

### Mnemonic

> Probability sampling in four - Simple random, Systematic, Stratified, Cluster: 'Simple Systems Stratify Clusters'. Stratify to reduce variance by making groups internally alike; cluster to reduce cost by sampling whole groups, which raises variance. That trade-off is the whole subject.

### Mind map

```mermaid
mindmap
  root((Sampling theory))
    Probability
      SRS
      stratified
      systematic
      cluster
    Non-probability
      quota
      judgement
      convenience
    Errors
      sampling
      non-sampling
```

### Past questions (practice)

- [2024] Ina simple random sample of 200 from a population of 2400 colleges, 120 colleges were in favour of a proposal. Estimate the total number of colleges in the population that favoured the proposal and find the variance of this estimate (4 marks)
- [2024] Consider a systematic sampling of selecting n units from a population of N units, where N= nk. Let (6 marks)
- [2024] Distinguish between Hotelling T in two sample problem and Mahalonobis D’ Statistics and obtain the interrelationship between them. What are they primarily used for? (4 marks)
- [2021] a all 8. What is the difference between random sampling and non-random sampling ? (3 marks)
- [2021] Let x be the mean of a random sample of size n from a population with mean | and variance (5 marks)

## 6. Design of experiments

### Key points

- Principles (Fisher): randomisation, replication, local control.
- CRD → RBD → LSD: LSD controls two sources of variation (rows and columns); each treatment once per row and column.
- BIBD (v,b,r,k,λ): bk = vr, λ(v−1) = r(k−1), Fisher's inequality b ≥ v; resolvable BIBD gives b ≥ v + r − 1.

### Mnemonic

> Fisher's 3 R's: Randomise, Replicate, Restrict (local control).

### Mind map

```mermaid
mindmap
  root((Design of experiments))
    Principles
      randomisation
      replication
      local control
    Designs
      CRD
      RBD
      LSD
      BIBD
      factorial
```

### Past questions (practice)

- [2024] Explain briefly the Latin Square- Model in design of experiment (4 marks)
- [2021] Give the layouts of a 4 x 4 Latin square design with the treatments A, 8, C and 0 (3 marks)
- [2021] For a resolvable BIBD with parameters v, b, r, k and A, show thatb2v+r—1 (5 marks)

## 7. Multivariate analysis and linear models

### Key points

- Hotelling's T² = n(x̄−μ0)'S⁻¹(x̄−μ0); multivariate analogue of the t-test.
- Quadratic form x'Ax; if A idempotent and x ~ N(0,I) then x'Ax ~ χ² with rank(A) d.f.
- Linear model Y = Xβ + U: OLS β̂ = (X'X)⁻¹X'Y; BLUE under Gauss–Markov.
- Autocorrelation: OLS stays unbiased but inefficient, standard errors are biased; detect with Durbin–Watson, remedy with GLS.

### Mnemonic

> Which multivariate method - Principal components to reduce dimensions, Factor analysis to find latent constructs, Discriminant analysis to classify into known groups, Cluster analysis to discover unknown groups, Canonical correlation to relate two sets: 'Reduce, Explain, Classify, Discover, Relate'.

### Mind map

```mermaid
mindmap
  root((Multivariate analysis and linear models))
    Multivariate
      multivariate normal
      Hotelling T²
      PCA
    Linear models
      OLS
      Gauss–Markov
      GLS
    Problems
      autocorrelation
      multicollinearity
      heteroscedasticity
```

### Past questions (practice)

- [2021] Explain the problem of auto-correlation in general regression model (3 marks)
- [2021] Define quadratic form (3 marks)
- [2021] i) Matrix ii) Idempotent matrix iii) Rank of a matrix. « 13. Define transition probability matrix (3 marks)

## 8. Stochastic processes

### Key points

- Markov chain: future depends only on present; transition matrix P with rows summing to 1.
- Ergodic theorem: an irreducible aperiodic positive-recurrent chain has a unique stationary π = πP with limiting probabilities π.

### Mnemonic

> The Markov property in one line: the future depends on the present alone, not on how you got here. A chain's states are classified as recurrent or transient, periodic or aperiodic, and a finite irreducible aperiodic chain always has a unique stationary distribution.

### Mind map

```mermaid
mindmap
  root((Stochastic processes))
    Chains
      transition matrix
      classification
      stationary distribution
    Processes
      Poisson process
      birth-death
      queues
```

### Past questions (practice)

- [2024] Define recurrent state of a Markov chain. Prove or disprove: A state 7 is recurrent if and eo ° n (4 marks)
- [2021] State Ergodic theorem (3 marks)

## 9. Statistics: mathematical methods

### Key points

- Matrix algebra for statistics: rank, trace, idempotent matrices (P² = P, so eigenvalues 0 or 1, rank = trace), quadratic forms, positive definiteness; a dispersion matrix must be symmetric positive semi-definite.
- Generalised (Moore-Penrose) inverse A⁻: AA⁻A = A; needed for normal equations X'Xβ = X'y when X is not of full rank, i.e. in every non-orthogonal design.
- Spectral decomposition A = PΛP' for a real symmetric A, with P orthogonal; this is what makes principal component analysis and the distribution of quadratic forms work.
- Cochran's theorem: if Q₁ + ... + Qₖ = Σz² with z ~ N(0, I) and Σrank(Qᵢ) = n, then the Qᵢ are independent chi-squares - the algebraic basis of every ANOVA table.
- Real analysis needed: Riemann vs Lebesgue integration, monotone and dominated convergence theorems, Fatou's lemma; interchanging limit and expectation is justified by these, not by convenience.
- Transforms: Laplace and Fourier transforms, and the characteristic function as a Fourier-Stieltjes transform; uniqueness and inversion theorems give the standard route to distributions of sums.
- Difference and differential equations for Markov chains and birth-death processes; generating functions solve them.
- Numerical methods: Newton-Raphson and Fisher scoring for maximum likelihood, numerical integration for Bayesian posteriors, interpolation formulae (Newton, Lagrange) in life tables and actuarial work.

### Mnemonic

> Four pillars - Matrices, Measure, Transforms, Numerics: 'My Mother Takes Notes'.

### Mind map

```mermaid
mindmap
  root((Statistics: mathematical methods))
    Matrix algebra
      rank and trace
      idempotent
      quadratic forms
      g-inverse
      spectral decomposition
    Real analysis
      Riemann vs Lebesgue
      MCT and DCT
      Fatou
    Transforms
      Laplace
      Fourier
      characteristic function
    Numerics
      Newton-Raphson
      Fisher scoring
      interpolation
```

## 10. Other / unmapped

### Past questions (practice)

- [2024] Let X Be distributed as Np(u, (4 marks)
- [2024] A=|0 -1 1). Find A® by using Cayley- Hamilton theorem.  0 tS (4 marks)
- [2024] If fER (a) and g€ R (a) on [ (4 marks)
- [2021] x, v<xe<i S. Examine whether f(x) = 42 1<x<2 (3 marks)
- [2021] Define the following : (3 marks)

## 30-day spaced-repetition schedule

- **Day 1:** LEARN: Probability distributions (read notes, draw the mind map from memory, write 1 answer)
- **Day 2:** LEARN: Probability and limit theorems (read notes, draw the mind map from memory, write 1 answer); REVISE: Probability distributions (recall points blank-page, then check; flashcards)
- **Day 3:** LEARN: Testing of hypotheses and non-parametric tests (read notes, draw the mind map from memory, write 1 answer); REVISE: Probability and limit theorems (recall points blank-page, then check; flashcards)
- **Day 4:** LEARN: Estimation theory (read notes, draw the mind map from memory, write 1 answer); REVISE: Probability distributions (recall points blank-page, then check; flashcards); REVISE: Testing of hypotheses and non-parametric tests (recall points blank-page, then check; flashcards)
- **Day 5:** MOCK: timed answer-writing, 5 past questions mixed from all topics studied so far; REVISE: Probability and limit theorems (recall points blank-page, then check; flashcards); REVISE: Estimation theory (recall points blank-page, then check; flashcards)
- **Day 6:** LEARN: Sampling theory (read notes, draw the mind map from memory, write 1 answer); REVISE: Testing of hypotheses and non-parametric tests (recall points blank-page, then check; flashcards)
- **Day 7:** LEARN: Design of experiments (read notes, draw the mind map from memory, write 1 answer); REVISE: Estimation theory (recall points blank-page, then check; flashcards); REVISE: Sampling theory (recall points blank-page, then check; flashcards)
- **Day 8:** LEARN: Multivariate analysis and linear models (read notes, draw the mind map from memory, write 1 answer); REVISE: Probability distributions (recall points blank-page, then check; flashcards); REVISE: Design of experiments (recall points blank-page, then check; flashcards)
- **Day 9:** LEARN: Stochastic processes (read notes, draw the mind map from memory, write 1 answer); REVISE: Probability and limit theorems (recall points blank-page, then check; flashcards); REVISE: Sampling theory (recall points blank-page, then check; flashcards); REVISE: Multivariate analysis and linear models (recall points blank-page, then check; flashcards)
- **Day 10:** MOCK: timed answer-writing, 5 past questions mixed from all topics studied so far; REVISE: Testing of hypotheses and non-parametric tests (recall points blank-page, then check; flashcards); REVISE: Design of experiments (recall points blank-page, then check; flashcards); REVISE: Stochastic processes (recall points blank-page, then check; flashcards)
- **Day 11:** LEARN: Statistics: mathematical methods (read notes, draw the mind map from memory, write 1 answer); REVISE: Estimation theory (recall points blank-page, then check; flashcards); REVISE: Multivariate analysis and linear models (recall points blank-page, then check; flashcards)
- **Day 12:** LEARN: Other / unmapped (read notes, draw the mind map from memory, write 1 answer); REVISE: Stochastic processes (recall points blank-page, then check; flashcards); REVISE: Statistics: mathematical methods (recall points blank-page, then check; flashcards)
- **Day 13:** REVISE: Sampling theory (recall points blank-page, then check; flashcards); REVISE: Other / unmapped (recall points blank-page, then check; flashcards)
- **Day 14:** REVISE: Design of experiments (recall points blank-page, then check; flashcards); REVISE: Statistics: mathematical methods (recall points blank-page, then check; flashcards)
- **Day 15:** REVISE: Probability distributions (recall points blank-page, then check; flashcards); REVISE: Multivariate analysis and linear models (recall points blank-page, then check; flashcards); REVISE: Other / unmapped (recall points blank-page, then check; flashcards); MOCK: timed answer-writing, 5 past questions mixed from all topics
- **Day 16:** REVISE: Probability and limit theorems (recall points blank-page, then check; flashcards); REVISE: Stochastic processes (recall points blank-page, then check; flashcards)
- **Day 17:** REVISE: Testing of hypotheses and non-parametric tests (recall points blank-page, then check; flashcards)
- **Day 18:** REVISE: Estimation theory (recall points blank-page, then check; flashcards); REVISE: Statistics: mathematical methods (recall points blank-page, then check; flashcards)
- **Day 19:** REVISE: Other / unmapped (recall points blank-page, then check; flashcards)
- **Day 20:** REVISE: Sampling theory (recall points blank-page, then check; flashcards); MOCK: timed answer-writing, 5 past questions mixed from all topics
- **Day 21:** REVISE: Design of experiments (recall points blank-page, then check; flashcards)
- **Day 22:** REVISE: Multivariate analysis and linear models (recall points blank-page, then check; flashcards)
- **Day 23:** REVISE: Stochastic processes (recall points blank-page, then check; flashcards)
- **Day 25:** REVISE: Statistics: mathematical methods (recall points blank-page, then check; flashcards); MOCK: timed answer-writing, 5 past questions mixed from all topics
- **Day 26:** REVISE: Other / unmapped (recall points blank-page, then check; flashcards)
- **Day 30:** MOCK: timed answer-writing, 5 past questions mixed from all topics

