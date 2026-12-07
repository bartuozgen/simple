v {xschem version=3.4.6 file_version=1.2}
G {}
K {}
V {}
S {}
E {}
T {ADC  -  2-bit flash: resistor ladder + 3 comparators} -40 -340 0 0 0.5 0.5 {}
C {devices/vdd.sym} 0 -260 0 0 {name=l1 lab=vdd}
N 0 -260 0 -230 {}
C {devices/res.sym} 0 -200 0 0 {name=R4 value=5k}
C {devices/res.sym} 0 0 0 0 {name=R3 value=5k}
C {devices/res.sym} 0 200 0 0 {name=R2 value=5k}
C {devices/res.sym} 0 340 0 0 {name=R1 value=5k}
N 0 -170 0 -120 {}
N 0 -120 0 -30 {}
N 0 30 0 80 {}
N 0 80 0 170 {}
N 0 230 0 280 {}
N 0 280 0 310 {}
N 0 370 0 390 {}
C {devices/gnd.sym} 0 390 0 0 {name=l2 lab=0}
C {devices/ipin.sym} 40 -300 0 0 {name=p3 lab=ain}
N 40 -300 120 -300 {}
N 120 -300 120 -160 {}
N 120 -160 120 40 {}
N 120 40 120 240 {}
C {comp.sym} 250 -140 0 0 {name=xc2}
N 120 -160 170 -160 {}
N 0 -120 170 -120 {}
N 230 -200 230 -220 {}
C {devices/lab_pin.sym} 230 -220 0 1 {name=l4 sig_type=std_logic lab=vdd}
N 230 -80 230 -60 {}
C {devices/lab_pin.sym} 230 -60 0 1 {name=l5 sig_type=std_logic lab=vb}
N 330 -140 420 -140 {}
C {devices/opin.sym} 420 -140 0 1 {name=p6 lab=d2}
C {comp.sym} 250 60 0 0 {name=xc1}
N 120 40 170 40 {}
N 0 80 170 80 {}
N 230 0 230 -20 {}
C {devices/lab_pin.sym} 230 -20 0 1 {name=l7 sig_type=std_logic lab=vdd}
N 230 120 230 140 {}
C {devices/lab_pin.sym} 230 140 0 1 {name=l8 sig_type=std_logic lab=vb}
N 330 60 420 60 {}
C {devices/opin.sym} 420 60 0 1 {name=p9 lab=d1}
C {comp.sym} 250 260 0 0 {name=xc0}
N 120 240 170 240 {}
N 0 280 170 280 {}
N 230 200 230 180 {}
C {devices/lab_pin.sym} 230 180 0 1 {name=l10 sig_type=std_logic lab=vdd}
N 230 320 230 340 {}
C {devices/lab_pin.sym} 230 340 0 1 {name=l11 sig_type=std_logic lab=vb}
N 330 260 420 260 {}
C {devices/opin.sym} 420 260 0 1 {name=p12 lab=d0}
T {ref ladder} -90 -10 0 0 0.20 0.20 {layer=8}
C {devices/ipin.sym} -160 440 0 0 {name=p13 lab=vb}
N -160 440 -120 440 {}
C {devices/lab_pin.sym} -120 440 0 1 {name=l14 sig_type=std_logic lab=vb}
C {devices/iopin.sym} -160 480 0 0 {name=p15 lab=vdd}
N -160 480 -120 480 {}
C {devices/lab_pin.sym} -120 480 0 1 {name=l16 sig_type=std_logic lab=vdd}
