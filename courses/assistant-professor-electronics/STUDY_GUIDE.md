# Assistant Professor - Electronics: study guide

- **Past papers analysed:** 1 (2023)
- **Past questions extracted:** 19
- **Syllabus:** not published separately; topics are taken from past papers

## Exam pattern

Assistant Professor (Collegiate Education) descriptive paper: about 20 questions of 3, 5 and 8 marks on the subject at postgraduate (NET) level, sometimes with research methodology and higher-education pedagogy.

## How to use this guide

1. Study topics in the order below (most-asked first).
2. For each topic: read the points, close the page, write them from memory, then check (retrieval practice).
3. Redraw the mind map from memory; use the mnemonic for lists.
4. Revise each topic 1, 3, 7, 14 and 30 days after first study (spaced repetition). The schedule below does this for you.
5. Every 5th day, write timed answers to mixed past questions (interleaving + exam rehearsal).
See [METHOD.md](../../METHOD.md) for the science behind this.

## Topics ranked by past-paper weight

| Rank | Topic | Questions | Marks |
|---|---|---|---|
| 1 | Devices, circuits and VLSI | 8 | 38 |
| 2 | Communication, signals and control | 5 | 26 |
| 3 | Microprocessors, EM and instrumentation | 5 | 23 |
| 4 | Other / unmapped | 1 | 5 |

## 1. Devices, circuits and VLSI

### Key points

- Fill factor = Pmax/(Voc × Isc); squareness of I–V curve.
- CCD (charge shifted to one output amplifier – low noise) vs CMOS sensor (amplifier per pixel – low power, fast, cheap).
- NMOS saturation: ID = ½ μnCox (W/L)(VGS − Vt)².
- Constant-field scaling by S: dimensions and voltages /S, delay /S, power per device /S², power density constant.
- Carry look-ahead: Pi = Ai⊕Bi, Gi = AiBi, Ci+1 = Gi + PiCi.
- DAC: full scale = step × (2ⁿ − 1); resolution % = 1/(2ⁿ − 1) × 100.

### Mnemonic

> A transistor's three regions - Cut-off (off), Active or saturation (amplifier), Saturation or triode (switch): BJT amplifies in active, switches in saturation; MOSFET amplifies in saturation, switches in triode. The names swap between the two devices, which is the standard exam trap.

### Mind map

```mermaid
mindmap
  root((Devices, circuits and VLSI))
    Devices
      MOSFET
      SCR
      solar cell
      sensors
    Analog
      regulators
      op-amps
    Digital and VLSI
      adders
      DAC
      scaling
```

### Past questions (practice)

- [2023] What is Fill Factor (FF) in solar PV cell operation ? Mlustrate it using power-voltage curve of solar PV cell (4 marks)
- [2023] What is Charge-Coupled Device (CCD) sensor ? How CCD sensor is different from CMOS Sensors 7 (4 marks)
- [2023] Design a series voltage regulator for an output voltage of SV. Input voltage is in the range of 6.6V to 10.0 Assume fixed output current of 50 mA, transistor gain of 50, minimum Zener current of 9 mA and maximum Zener current of 49 mA, (4 marks)
- [2023] A6 bit DAC has a step size of 10 mV. Determine the full-scale output voltage and percentage resolution (4 marks)
- [2023] An SCR in its forward blocking region has (4 marks)
- [2023] Inan NMOS transistor W/L = 20 and COX = 100 wA/V? and V_ = 0.5 V. Find the value of V_ required to operate the device asa 1 kf? resistor at small (6 marks)
- [2023] Ina typical constant field CMOS scaling process, the channel dimension Is scaled by LS and the oxide thickness and supply voltage are scaled by A Find the scaling in  i) Gate area ii) Gate capacitance iii) Carrier density in the channel (6 marks)
- [2023] For an N-bit adder, G (Carry Generate) and P (Carry Propagate) are expressed as follows :  P=A@B G,= AB, Give the generalized expression for output carry C,_ ,. If carry C, is computed as a function of P, G, C_ which is independent of another internal carries, then find the number of ‘AND’ gates required for C, computation (6 marks)

## 2. Communication, signals and control

### Key points

- Radar range: Rmax = [Pt G Ae σ / ((4π)² Smin)]^(1/4).
- PCM bit rate = n × fs (fs ≥ 2fm); SQNR ≈ 6.02n + 1.76 dB.
- LTI output = convolution x[n] * h[n].

### Mnemonic

> Nyquist in one line: sample at more than twice the highest frequency or you get aliasing. Stability in one line: all poles in the left half plane for a continuous system, all poles inside the unit circle for a discrete one.

### Mind map

```mermaid
mindmap
  root((Communication, signals and control))
    Communication
      radar
      fibre
      PCM
    Signals
      LTI
      convolution
    Control
      block diagram reduction
```

### Past questions (practice)

- [2023] Derive radar range equation (4 marks)
- [2023] A multimode graded index fiber exhibits total pulse broadening of (4 marks)
- [2023] Aninput discrete time signal x[n] = 6[n] + 2u[n—1]—u[n—4] -u[n=5] is applied to an LTI system with impulse response (6 marks)
- [2023] 1.5 MHz information signal with a dynamic range of 64 mW is sampled, quantized and encoded using @ direct binary code. The quantization is linear with 512 levels. Determine maximum possible bit deviation and amplitude of one quantization level.  -3- 112/23 (6 marks)
- [2023] Reduce the system shown in below Fig. 19 to a single transfer function. H,(S) VS) + VS) + (6 marks)

## 3. Microprocessors, EM and instrumentation

### Key points

- Maxwell added displacement current ε0 ∂E/∂t to Ampère's law to satisfy continuity (capacitor charging paradox).
- 8051 external interrupts INT0/INT1: edge or level triggered (TCON IT0/IT1), enabled via IE, vector addresses 0003H, 0013H.

### Mnemonic

> Maxwell's four equations by what each says - Gauss for charge, Gauss for magnetism (no monopoles), Faraday for a changing field making a voltage, Ampere-Maxwell for a current making a field: 'Charge, No monopole, Change makes voltage, Current makes field'.

### Mind map

```mermaid
mindmap
  root((Microprocessors, EM and instrumentation))
    Processors
      8085
      8051
    Fields
      Maxwell's equations
    Instruments
      potentiometer
      piezo transducer
```

### Past questions (practice)

- [2023] Explain the operation of execution of the 085 instruction “MOV r, M" with the description of all the relevant pins (signals) of the microprocessor (4 marks)
- [2023] Determine the maximum sensitivity of S cm, 5 watts single turn 360° potentiometers of total resistance of 100 0 and 1000 2 (4 marks)
- [2023] a) Explain the hardware mechanism provided in 8051 microcontroller to handle external interrupts with the status of relevant SFRs.  b) Write an assembly language program to do the conversion of hexadecimal numbers to BCD numbers using a subroutine for 8051 microcontroller, (3 marks)
- [2023] Briefly explain inconsistency of Ampere’s circuital law and how Maxwell modified it (6 marks)
- [2023] A piezoelectric transducer has a capacitance of 1000 pF and a charge sensitivity of 4~ 10 coulombs/em.  The connecting cable has a capacitance of 400 pF. The display device has an input impedance of 1 MQ? resistance and 50 pF capacitance connected in parallel. i) What is the voltage sensitivity of the piezoelectric transducer alone ? ii) What is the high frequency sensitivity in V/cm of the entire system ? iii) What is the lowest frequency that can be measured with 2% error ? (6 marks)

## 4. Other / unmapped

### Past questions (practice)

- [2023] For the following circuit, find V,, by suitable method.  100 + j200¥ (5 marks)

## 30-day spaced-repetition schedule

- **Day 1:** LEARN: Devices, circuits and VLSI (read notes, draw the mind map from memory, write 1 answer)
- **Day 2:** LEARN: Communication, signals and control (read notes, draw the mind map from memory, write 1 answer); REVISE: Devices, circuits and VLSI (recall points blank-page, then check; flashcards)
- **Day 3:** LEARN: Microprocessors, EM and instrumentation (read notes, draw the mind map from memory, write 1 answer); REVISE: Communication, signals and control (recall points blank-page, then check; flashcards)
- **Day 4:** LEARN: Other / unmapped (read notes, draw the mind map from memory, write 1 answer); REVISE: Devices, circuits and VLSI (recall points blank-page, then check; flashcards); REVISE: Microprocessors, EM and instrumentation (recall points blank-page, then check; flashcards)
- **Day 5:** REVISE: Communication, signals and control (recall points blank-page, then check; flashcards); REVISE: Other / unmapped (recall points blank-page, then check; flashcards); MOCK: timed answer-writing, 5 past questions mixed from all topics
- **Day 6:** REVISE: Microprocessors, EM and instrumentation (recall points blank-page, then check; flashcards)
- **Day 7:** REVISE: Other / unmapped (recall points blank-page, then check; flashcards)
- **Day 8:** REVISE: Devices, circuits and VLSI (recall points blank-page, then check; flashcards)
- **Day 9:** REVISE: Communication, signals and control (recall points blank-page, then check; flashcards)
- **Day 10:** REVISE: Microprocessors, EM and instrumentation (recall points blank-page, then check; flashcards); MOCK: timed answer-writing, 5 past questions mixed from all topics
- **Day 11:** REVISE: Other / unmapped (recall points blank-page, then check; flashcards)
- **Day 15:** REVISE: Devices, circuits and VLSI (recall points blank-page, then check; flashcards); MOCK: timed answer-writing, 5 past questions mixed from all topics
- **Day 16:** REVISE: Communication, signals and control (recall points blank-page, then check; flashcards)
- **Day 17:** REVISE: Microprocessors, EM and instrumentation (recall points blank-page, then check; flashcards)
- **Day 18:** REVISE: Other / unmapped (recall points blank-page, then check; flashcards)
- **Day 20:** MOCK: timed answer-writing, 5 past questions mixed from all topics
- **Day 25:** MOCK: timed answer-writing, 5 past questions mixed from all topics
- **Day 30:** MOCK: timed answer-writing, 5 past questions mixed from all topics

