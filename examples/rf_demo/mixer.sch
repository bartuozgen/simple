v {xschem version=3.4.6 file_version=1.2}
G {}
K {}
V {}
S {}
E {}
T {Mixer  -  single-balanced active mixer} -20 -240 0 0 0.5 0.5 {}
C {devices/vdd.sym} 200 -170 0 0 {name=l1 lab=vdd}
N 100 -130 100 -150 {}
N 100 -150 200 -150 {}
N 200 -150 300 -150 {}
N 300 -150 300 -130 {}
N 200 -150 200 -170 {}
C {devices/res.sym} 100 -100 0 0 {name=RL1 value=1k}
C {devices/res.sym} 300 -100 0 0 {name=RL2 value=1k}
N 100 -70 100 -50 {}
N 100 -50 100 -30 {}
N 300 -70 300 -50 {}
N 300 -50 300 -30 {}
N 100 -50 20 -50 {}
C {devices/opin.sym} 20 -50 0 0 {name=p2 lab=if_p}
N 300 -50 380 -50 {}
C {devices/opin.sym} 380 -50 0 1 {name=p3 lab=if_n}
C {devices/nmos4.sym} 80 0 0 0 {name=M2 model=nch w=20u l=0.18u m=1}
C {devices/nmos4.sym} 320 0 0 1 {name=M3 model=nch w=20u l=0.18u m=1}
N 100 0 150 0 {}
C {devices/gnd.sym} 150 0 0 0 {name=l4 lab=0}
N 300 0 250 0 {}
C {devices/gnd.sym} 250 0 0 0 {name=l5 lab=0}
C {devices/ipin.sym} -40 0 0 0 {name=p6 lab=lo_p}
N -40 0 60 0 {}
C {devices/ipin.sym} 440 0 0 1 {name=p7 lab=lo_n}
N 340 0 440 0 {}
N 100 30 100 50 {}
N 100 50 200 50 {}
N 200 50 300 50 {}
N 300 50 300 30 {}
C {devices/nmos4.sym} 180 110 0 0 {name=M1 model=nch w=40u l=0.18u m=1}
N 200 50 200 80 {}
N 200 140 200 160 {}
C {devices/gnd.sym} 200 160 0 0 {name=l8 lab=0}
N 200 110 250 110 {}
C {devices/gnd.sym} 250 110 0 0 {name=l9 lab=0}
C {devices/ipin.sym} -40 110 0 0 {name=p10 lab=rf}
N -40 110 30 110 {}
C {devices/capa.sym} 60 110 1 0 {name=Cin value=2p}
N 90 110 140 110 {}
N 140 110 160 110 {}
C {devices/res.sym} 140 170 0 0 {name=Rb value=10k}
N 140 110 140 140 {}
N 140 200 140 220 {}
C {devices/lab_pin.sym} 140 220 0 1 {name=l11 sig_type=std_logic lab=vb}
T {LO switching pair} 150 -20 0 0 0.20 0.20 {layer=8}
T {RF gm} 220 90 0 0 0.20 0.20 {layer=8}
C {devices/ipin.sym} -40 260 0 0 {name=p12 lab=vb}
N -40 260 0 260 {}
C {devices/lab_pin.sym} 0 260 0 1 {name=l13 sig_type=std_logic lab=vb}
C {devices/iopin.sym} -40 300 0 0 {name=p14 lab=vdd}
N -40 300 0 300 {}
C {devices/lab_pin.sym} 0 300 0 1 {name=l15 sig_type=std_logic lab=vdd}
