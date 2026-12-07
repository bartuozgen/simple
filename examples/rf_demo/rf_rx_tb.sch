v {xschem version=3.4.6 file_version=1.2}
G {}
K {}
V {}
S {}
E {}
T {RF receiver testbench} -300 -200 0 0 0.5 0.5 {}
C {devices/vsource.sym} -300 60 0 0 {name=Vrf value="dc 0 ac 1 sin(0 20m 2.45G)"}
N -300 90 -300 110 {}
C {devices/gnd.sym} -300 110 0 0 {name=l1 lab=0}
C {devices/res.sym} -220 0 1 0 {name=Rs value=50}
N -300 30 -300 0 {}
N -300 0 -250 0 {}
N -190 0 -150 0 {}
N -150 0 -100 0 {}
C {devices/lab_pin.sym} -150 0 0 0 {name=l2 sig_type=std_logic lab=rf_in}
C {devices/vsource.sym} -300 -120 0 0 {name=Vdd value=1.8}
N -300 -150 -300 -170 {}
C {devices/vdd.sym} -300 -170 0 0 {name=l3 lab=vdd}
N -300 -90 -300 -70 {}
C {devices/gnd.sym} -300 -70 0 0 {name=l4 lab=0}
C {rf_rx.sym} 0 0 0 0 {name=xdut}
N 0 -80 0 -100 {}
C {devices/vdd.sym} 0 -100 0 0 {name=l5 lab=vdd}
N 100 -40 200 -40 {}
N 200 -40 200 -30 {}
N 200 -40 260 -40 {}
C {devices/lab_pin.sym} 260 -40 0 1 {name=l6 sig_type=std_logic lab=if_out}
C {devices/capa.sym} 200 0 0 0 {name=Cload value=100f}
N 200 30 200 50 {}
C {devices/gnd.sym} 200 50 0 0 {name=l7 lab=0}
N 100 0 140 0 {}
C {devices/lab_pin.sym} 140 0 0 1 {name=l8 sig_type=std_logic lab=d2}
N 100 20 140 20 {}
C {devices/lab_pin.sym} 140 20 0 1 {name=l9 sig_type=std_logic lab=d1}
N 100 40 140 40 {}
C {devices/lab_pin.sym} 140 40 0 1 {name=l10 sig_type=std_logic lab=d0}
