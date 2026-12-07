v {xschem version=3.4.6 file_version=1.2}
G {}
K {}
V {}
S {}
E {}
T {RF receiver  -  LNA > mixer > IF amplifier > 2-bit flash ADC} -160 -220 0 0 0.5 0.5 {}
C {devices/ipin.sym} -160 0 0 0 {name=p1 lab=rf_in}
N -160 0 -80 0 {}
C {devices/iopin.sym} -160 -140 0 0 {name=p2 lab=vdd}
N -160 -140 -120 -140 {}
C {devices/lab_pin.sym} -120 -140 0 1 {name=l3 sig_type=std_logic lab=vdd}
C {lna.sym} 0 0 0 0 {name=xlna}
N 80 0 120 0 {}
N 120 0 160 0 {}
C {devices/lab_pin.sym} 120 0 0 1 {name=l4 sig_type=std_logic lab=lna_out}
C {mixer.sym} 240 0 0 0 {name=xmix}
C {osc.sym} 240 220 0 0 {name=xosc}
N 240 140 240 110 {}
N 240 110 240 80 {}
C {devices/lab_pin.sym} 240 110 0 0 {name=l5 sig_type=std_logic lab=lo_p}
N 270 140 270 110 {}
N 270 110 270 80 {}
C {devices/lab_pin.sym} 270 110 0 1 {name=l6 sig_type=std_logic lab=lo_n}
C {amp.sym} 480 0 0 0 {name=xamp}
N 320 -20 360 -20 {}
N 360 -20 400 -20 {}
C {devices/lab_pin.sym} 360 -20 0 0 {name=l7 sig_type=std_logic lab=if_p}
N 320 20 360 20 {}
N 360 20 400 20 {}
C {devices/lab_pin.sym} 360 20 0 1 {name=l8 sig_type=std_logic lab=if_n}
C {adc.sym} 720 0 0 0 {name=xadc}
N 560 0 600 0 {}
N 600 0 640 0 {}
N 600 0 600 -140 {}
N 600 -140 900 -140 {}
C {devices/opin.sym} 900 -140 0 1 {name=p9 lab=if_out}
N 810 -20 900 -20 {}
C {devices/opin.sym} 900 -20 0 1 {name=p10 lab=d2}
N 810 0 900 0 {}
C {devices/opin.sym} 900 0 0 1 {name=p11 lab=d1}
N 810 20 900 20 {}
C {devices/opin.sym} 900 20 0 1 {name=p12 lab=d0}
N -20 -60 -20 -80 {}
C {devices/vdd.sym} -20 -80 0 0 {name=l13 lab=vdd}
N 240 -80 240 -100 {}
C {devices/vdd.sym} 240 -100 0 0 {name=l14 lab=vdd}
N 460 -60 460 -80 {}
C {devices/vdd.sym} 460 -80 0 0 {name=l15 lab=vdd}
N 700 -80 700 -100 {}
C {devices/vdd.sym} 700 -100 0 0 {name=l16 lab=vdd}
N 160 220 110 220 {}
C {devices/lab_pin.sym} 110 220 0 0 {name=l17 sig_type=std_logic lab=vdd}
C {bias.sym} -100 220 0 0 {name=xbias}
N -100 170 -100 150 {}
C {devices/vdd.sym} -100 150 0 0 {name=l18 lab=vdd}
N -40 220 0 220 {}
C {devices/lab_pin.sym} 0 220 0 1 {name=l19 sig_type=std_logic lab=vb}
N -20 60 -20 80 {}
C {devices/lab_pin.sym} -20 80 0 1 {name=l20 sig_type=std_logic lab=vb}
N 210 80 210 100 {}
C {devices/lab_pin.sym} 210 100 0 1 {name=l21 sig_type=std_logic lab=vb}
N 240 300 240 320 {}
C {devices/lab_pin.sym} 240 320 0 1 {name=l22 sig_type=std_logic lab=vb}
N 460 60 460 80 {}
C {devices/lab_pin.sym} 460 80 0 1 {name=l23 sig_type=std_logic lab=vb}
N 700 80 700 100 {}
C {devices/lab_pin.sym} 700 100 0 1 {name=l24 sig_type=std_logic lab=vb}
