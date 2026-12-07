v {xschem version=3.4.6 file_version=1.2}
G {}
K {}
V {}
S {}
E {}
T {Comparator  -  open-loop OTA + CMOS inverter} -120 -160 0 0 0.5 0.5 {}
C {amp.sym} 0 0 0 0 {name=xota}
N -20 -60 -20 -80 {}
C {devices/vdd.sym} -20 -80 0 0 {name=l1 lab=vdd}
N -20 60 -20 80 {}
C {devices/lab_pin.sym} -20 80 0 1 {name=l2 sig_type=std_logic lab=vb}
C {devices/ipin.sym} -160 -20 0 0 {name=p3 lab=inp}
N -160 -20 -80 -20 {}
C {devices/ipin.sym} -160 20 0 0 {name=p4 lab=inn}
N -160 20 -80 20 {}
C {devices/pmos4.sym} 180 -40 0 0 {name=M1 model=pch w=4u l=0.18u m=1}
C {devices/nmos4.sym} 180 40 0 0 {name=M2 model=nch w=2u l=0.18u m=1}
N 80 0 140 0 {}
N 160 -40 140 -40 {}
N 140 -40 140 0 {}
N 140 0 140 40 {}
N 140 40 160 40 {}
N 200 -10 200 0 {}
N 200 0 200 10 {}
N 200 0 300 0 {}
C {devices/opin.sym} 300 0 0 1 {name=p5 lab=out}
N 200 -70 200 -90 {}
C {devices/vdd.sym} 200 -90 0 0 {name=l6 lab=vdd}
N 200 70 200 90 {}
C {devices/gnd.sym} 200 90 0 0 {name=l7 lab=0}
N 200 -40 250 -40 {}
C {devices/lab_pin.sym} 250 -40 0 1 {name=l8 sig_type=std_logic lab=vdd}
N 200 40 250 40 {}
C {devices/gnd.sym} 250 40 0 0 {name=l9 lab=0}
C {devices/ipin.sym} -160 120 0 0 {name=p10 lab=vb}
N -160 120 -120 120 {}
C {devices/lab_pin.sym} -120 120 0 1 {name=l11 sig_type=std_logic lab=vb}
C {devices/iopin.sym} -160 160 0 0 {name=p12 lab=vdd}
N -160 160 -120 160 {}
C {devices/lab_pin.sym} -120 160 0 1 {name=l13 sig_type=std_logic lab=vdd}
