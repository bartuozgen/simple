// Which look the UI wears. `?look=quiet` switches for this tab; `?look=` returns to the default.
export const look=(()=>{
  if(typeof location==='undefined')return '';
  const asked=new URLSearchParams(location.search).get('look');
  try{if(asked!==null){if(asked)sessionStorage.setItem('simple-look',asked);else sessionStorage.removeItem('simple-look');}
    return sessionStorage.getItem('simple-look')??'';}catch{return asked??'';}
})();
export const quiet=look==='quiet';
