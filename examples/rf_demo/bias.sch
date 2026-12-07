v {xschem version=3.4.6 file_version=1.2}
G {}
K {}
V {}
S {}
E {}
T {Bias generator  -  Rref + diode-connected NMOS} 0 -160 0 0 0.5 0.5 {}
C {devices/iopin.sym} -40 -110 0 0 {name=p1 lab=vdd}
N -40 -110 0 -110 {}
C {devices/lab_pin.sym} 0 -110 0 1 {name=l2 sig_type=std_logic lab=vdd}
C {devices/vdd.sym} 100 -90 0 0 {name=l3 lab=vdd}
N 100 -90 100 -70 {}
C {devices/res.sym} 100 -40 0 0 {name=Rref value=20k}
C {devices/nmos4.sym} 120 60 0 1 {name=M1 model=nch w=10u l=1u m=1}
N 100 -10 100 10 {}
N 100 10 100 30 {}
N 100 10 160 10 {}
N 160 10 240 10 {}
N 160 10 160 60 {}
N 160 60 140 60 {}
N 100 90 100 110 {}
C {devices/gnd.sym} 100 110 0 0 {name=l4 lab=0}
N 100 60 50 60 {}
C {devices/gnd.sym} 50 60 0 0 {name=l5 lab=0}
C {devices/opin.sym} 240 10 0 1 {name=p6 lab=vb}
