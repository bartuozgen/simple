v {xschem version=3.4.6 file_version=1.2}
G {}
K {}
V {}
S {}
E {}
T {LNA  -  cascode, inductively degenerated common source} -40 -260 0 0 0.5 0.5 {}
C {devices/ipin.sym} -40 40 0 0 {name=p1 lab=rf_in}
N -40 40 70 40 {}
C {devices/capa.sym} 100 40 1 0 {name=Cin value=2p}
N 130 40 150 40 {}
N 150 40 170 40 {}
C {devices/ind.sym} 200 40 1 0 {name=Lg value=3n}
N 230 40 260 40 {}
C {devices/res.sym} 150 110 0 0 {name=Rb value=10k}
N 150 40 150 80 {}
N 150 140 150 160 {}
C {devices/lab_pin.sym} 150 160 0 1 {name=l2 sig_type=std_logic lab=vb}
C {devices/nmos4.sym} 280 40 0 0 {name=M1 model=nch w=60u l=0.18u m=1}
N 300 40 350 40 {}
C {devices/gnd.sym} 350 40 0 0 {name=l3 lab=0}
C {devices/ind.sym} 300 120 0 0 {name=Ls value=0.5n}
N 300 70 300 90 {}
N 300 150 300 170 {}
C {devices/gnd.sym} 300 170 0 0 {name=l4 lab=0}
C {devices/nmos4.sym} 280 -60 0 0 {name=M2 model=nch w=60u l=0.18u m=1}
N 300 -30 300 10 {}
N 300 -60 350 -60 {}
C {devices/gnd.sym} 350 -60 0 0 {name=l5 lab=0}
N 260 -60 220 -60 {}
N 220 -60 220 -80 {}
C {devices/vdd.sym} 220 -80 0 0 {name=l6 lab=vdd}
C {devices/res.sym} 300 -160 0 0 {name=RD value=400}
N 300 -210 300 -190 {}
C {devices/vdd.sym} 300 -210 0 0 {name=l7 lab=vdd}
N 300 -130 300 -110 {}
N 300 -110 300 -90 {}
N 300 -110 440 -110 {}
C {devices/opin.sym} 440 -110 0 1 {name=p8 lab=rf_out}
C {devices/ipin.sym} -40 160 0 0 {name=p9 lab=vb}
N -40 160 0 160 {}
C {devices/lab_pin.sym} 0 160 0 1 {name=l10 sig_type=std_logic lab=vb}
C {devices/iopin.sym} -40 200 0 0 {name=p11 lab=vdd}
N -40 200 0 200 {}
C {devices/lab_pin.sym} 0 200 0 1 {name=l12 sig_type=std_logic lab=vdd}
