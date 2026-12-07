v {xschem version=3.4.6 file_version=1.2}
G {}
K {}
V {}
S {}
E {}
T {IF amplifier  -  5-transistor OTA} 0 -200 0 0 0.5 0.5 {}
C {devices/vdd.sym} 200 -130 0 0 {name=l1 lab=vdd}
N 100 -90 100 -110 {}
N 100 -110 200 -110 {}
N 200 -110 300 -110 {}
N 300 -110 300 -90 {}
N 200 -110 200 -130 {}
C {devices/pmos4.sym} 120 -60 0 1 {name=M3 model=pch w=20u l=0.5u m=1}
C {devices/pmos4.sym} 280 -60 0 0 {name=M4 model=pch w=20u l=0.5u m=1}
N 100 -60 50 -60 {}
C {devices/lab_pin.sym} 50 -60 0 0 {name=l2 sig_type=std_logic lab=vdd}
N 300 -60 350 -60 {}
C {devices/lab_pin.sym} 350 -60 0 1 {name=l3 sig_type=std_logic lab=vdd}
N 140 -60 200 -60 {}
N 200 -60 260 -60 {}
N 200 -60 200 -10 {}
N 200 -10 100 -10 {}
N 100 -30 100 -10 {}
N 100 -10 100 10 {}
N 300 -30 300 -10 {}
N 300 -10 300 10 {}
N 300 -10 440 -10 {}
C {devices/opin.sym} 440 -10 0 1 {name=p4 lab=out}
C {devices/nmos4.sym} 80 40 0 0 {name=M1 model=nch w=10u l=0.5u m=1}
C {devices/nmos4.sym} 320 40 0 1 {name=M2 model=nch w=10u l=0.5u m=1}
N 100 40 150 40 {}
C {devices/gnd.sym} 150 40 0 0 {name=l5 lab=0}
N 300 40 250 40 {}
C {devices/gnd.sym} 250 40 0 0 {name=l6 lab=0}
C {devices/ipin.sym} -40 40 0 0 {name=p7 lab=inp}
N -40 40 60 40 {}
C {devices/ipin.sym} 440 40 0 1 {name=p8 lab=inn}
N 340 40 440 40 {}
N 100 70 100 90 {}
N 100 90 200 90 {}
N 200 90 300 90 {}
N 300 90 300 70 {}
C {devices/nmos4.sym} 180 140 0 0 {name=M5 model=nch w=20u l=1u m=1}
N 200 90 200 110 {}
N 200 170 200 190 {}
C {devices/gnd.sym} 200 190 0 0 {name=l9 lab=0}
N 200 140 250 140 {}
C {devices/gnd.sym} 250 140 0 0 {name=l10 lab=0}
N 160 140 120 140 {}
C {devices/lab_pin.sym} 120 140 0 1 {name=l11 sig_type=std_logic lab=vb}
C {devices/ipin.sym} -40 220 0 0 {name=p12 lab=vb}
N -40 220 0 220 {}
C {devices/lab_pin.sym} 0 220 0 1 {name=l13 sig_type=std_logic lab=vb}
C {devices/iopin.sym} -40 260 0 0 {name=p14 lab=vdd}
N -40 260 0 260 {}
C {devices/lab_pin.sym} 0 260 0 1 {name=l15 sig_type=std_logic lab=vdd}
