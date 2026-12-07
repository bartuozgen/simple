v {xschem version=3.4.6 file_version=1.2}
G {}
K {}
V {}
S {}
E {}
T {LO  -  cross-coupled NMOS LC oscillator} 0 -240 0 0 0.5 0.5 {}
C {devices/vdd.sym} 200 -170 0 0 {name=l1 lab=vdd}
N 100 -130 100 -150 {}
N 100 -150 200 -150 {}
N 200 -150 300 -150 {}
N 300 -150 300 -130 {}
N 200 -150 200 -170 {}
C {devices/ind.sym} 100 -100 0 0 {name=L1 value=1n}
C {devices/ind.sym} 300 -100 0 0 {name=L2 value=1n}
N 100 -70 100 -50 {}
N 100 -50 100 -20 {}
N 100 -20 100 10 {}
N 300 -70 300 -50 {}
N 300 -50 300 -20 {}
N 300 -20 300 10 {}
C {devices/capa.sym} 200 -50 1 0 {name=Ct value=1p}
N 100 -50 170 -50 {}
N 230 -50 300 -50 {}
C {devices/nmos4.sym} 120 40 0 1 {name=M1 model=nch w=20u l=0.18u m=1}
C {devices/nmos4.sym} 280 40 0 0 {name=M2 model=nch w=20u l=0.18u m=1}
N 140 40 300 -20 {}
N 260 40 100 -20 {}
N 100 40 50 40 {}
C {devices/gnd.sym} 50 40 0 0 {name=l2 lab=0}
N 300 40 350 40 {}
C {devices/gnd.sym} 350 40 0 0 {name=l3 lab=0}
N 100 70 100 90 {}
N 100 90 200 90 {}
N 200 90 300 90 {}
N 300 90 300 70 {}
C {devices/nmos4.sym} 180 140 0 0 {name=M3 model=nch w=20u l=1u m=1}
N 200 90 200 110 {}
N 200 170 200 190 {}
C {devices/gnd.sym} 200 190 0 0 {name=l4 lab=0}
N 200 140 250 140 {}
C {devices/gnd.sym} 250 140 0 0 {name=l5 lab=0}
N 160 140 120 140 {}
C {devices/lab_pin.sym} 120 140 0 1 {name=l6 sig_type=std_logic lab=vb}
N 100 -20 20 -20 {}
C {devices/opin.sym} 20 -20 0 0 {name=p7 lab=lo_p}
N 300 -20 380 -20 {}
C {devices/opin.sym} 380 -20 0 1 {name=p8 lab=lo_n}
C {devices/ipin.sym} -40 220 0 0 {name=p9 lab=vb}
N -40 220 0 220 {}
C {devices/lab_pin.sym} 0 220 0 1 {name=l10 sig_type=std_logic lab=vb}
C {devices/iopin.sym} -40 260 0 0 {name=p11 lab=vdd}
N -40 260 0 260 {}
C {devices/lab_pin.sym} 0 260 0 1 {name=l12 sig_type=std_logic lab=vdd}
