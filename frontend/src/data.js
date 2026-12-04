// Single source of truth for wedding facts. Set ceremonyTime ('HH:MM', 24h, IST) once confirmed.
export const W = {
  bride:'VAISHNAVI.R', groom:'PRATHEEP RAJ A',
  groomParents:['ANBUKUMARAN.S','AMMU.A'], brideParents:['RAGOTHAMAN.R','BHARATHI.R'],
  music:'/assets/wedding-music.mp3',
  img:{couple:'/assets/couple.jpg',groom:'/assets/groom.jpg',bride:'/assets/bride.jpg'},
  ceremonyTime:'06:00',ceremonyEnd:'10:00',
  events:[
    {id:'engagement',embed:'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3242.9428044345423!2d80.1812106741229!3d13.133337611314033!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a52633428a5c685%3A0x2971100e242b037b!2sSUBHASRI%20MINI%20HALL!5e1!3m2!1sen!2sin!4v1796356038544!5m2!1sen!2sin',date:'2027-02-18',lat:13.13326988005284,lng:80.18378989405026,start:'16:00',end:'22:00'},
    {id:'reception',embed:'https://www.google.com/maps/embed?pb=!4v1796356151615!6m8!1m7!1sXXJEIoVPNpn70n5gQ6uNVw!2m2!1d13.09737639679602!2d80.18894852126542!3f6.21!4f-5.140000000000001!5f0.7820865974627469',date:'2027-04-22',lat:13.09737639679602,lng:80.18894852126542,start:'18:00'},
    {id:'ceremony',embed:'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3243.418641840233!2d80.1879344!3d13.097256899999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a5265006211f741%3A0x8c0f16e8e2420cb0!2sPadi%20shivan%20temple!5e1!3m2!1sen!2sin!4v1796356108032!5m2!1sen!2sin',date:'2027-04-23',lat:13.0972569,lng:80.1879344}
  ]
};
export const mapUrl=e=>`https://www.google.com/maps?q=${e.lat},${e.lng}`;
export const dirUrl=e=>`https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lng}`;
export const embedUrl=e=>e.embed;
