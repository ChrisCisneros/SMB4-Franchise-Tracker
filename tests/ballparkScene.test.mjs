import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parkScene,scenePoint,fieldPoint,homerSeat,walkScenePath,sceneWidth,sceneHeight,fieldFrame,flagMounts,pointOnField,sceneWalkDuration,sceneTripAt,sceneRouteLength,spectatorSpeed} from '../src/utils/ballparkScene.js';
import {crowdSeats} from '../src/utils/crowdExperience.js';
import {TEAM_BALLPARK_GEOMETRY} from '../src/utils/ballparkGeometryUtils.js';

const plan={key:'geometry',homeId:'home',awayId:'away',homeShare:.78,awayShare:.17,neutralShare:.05,homeAbbr:'SF'};
const seats=crowdSeats(plan);
test('operator coordinates round-trip through the single park projection',()=>{
 for(const point of [{x:0,y:0},{x:100,y:100},{x:50,y:88},{x:67,y:70}]){
  const roundTrip=fieldPoint(scenePoint(point));
  assert.ok(Math.abs(roundTrip.x-point.x)<1e-9);
  assert.ok(Math.abs(roundTrip.y-point.y)<1e-9);
 }
});

test('every existing park gives its seats and walking paths finite canvas coordinates',()=>{
 const boards=new Set(),shapes=new Set();
 for(const abbr of Object.keys(TEAM_BALLPARK_GEOMETRY)){
  const layout=parkScene({abbr});
  boards.add(layout.board.x);shapes.add(layout.field);
  for(const seat of seats){
   const p=layout.position(seat);
   assert.ok(p.x>0&&p.x<sceneWidth&&p.y>0&&p.y<sceneHeight,`${abbr} section ${seat.section} seat ${seat.i}`);
   if(seat.r===0&&seat.c%5===0){
    assert.deepEqual(walkScenePath(layout.path(seat),0),p);
    assert.deepEqual(walkScenePath(layout.path(seat),1),layout.gate);
   }
  }
 }
 assert.ok(boards.size>=4);
 assert.ok(shapes.size>=15);
});

test('opposite home run directions reach different real seating sections',()=>{
 const layout=parkScene({abbr:'SF'});
 const left=homerSeat(layout,seats,{id:1,targetX:13,targetY:38},plan.key);
 const center=homerSeat(layout,seats,{id:2,targetX:50,targetY:12},plan.key);
 const right=homerSeat(layout,seats,{id:3,targetX:87,targetY:37},plan.key);
 assert.ok(left.seat.section<center.seat.section||center.seat.section<right.seat.section);
 assert.notEqual(left.seat.section,right.seat.section);
 assert.ok(left.spot.x<center.spot.x&&center.spot.x<right.spot.x);
 assert.deepEqual(homerSeat(layout,seats,{id:1,targetX:13,targetY:38},plan.key),left);
});


test('the low camera gives foreground and outfield seating distinct portions of the scene',()=>{
 const layout=parkScene({abbr:'SF'});
 assert.ok(fieldFrame.height/sceneHeight<.45);
 const frontRail=layout.foreground('right',.65,0);
 const backRow=layout.foreground('right',.65,145);
 assert.ok(backRow.x>frontRail.x&&backRow.y>frontRail.y&&backRow.y<sceneHeight);
 const farFront=layout.rail(0,14);
 const farBack=layout.rail(0,100);
 assert.ok(farBack.y<farFront.y-70);
});


test('championship flags mount within the selected park scoreboard roof',()=>{
 for(const abbr of Object.keys(TEAM_BALLPARK_GEOMETRY)){
  const {board}=parkScene({abbr});
  for(const count of [1,3,12,27,45]){
   const mounts=flagMounts(board,count);
   assert.equal(mounts.length,count);
   assert.ok(mounts.every(m=>m.x>=board.x-board.w/2&&m.x+m.width<=board.x+board.w/2&&m.base<=board.y-38&&m.base-m.height>0));
  }
 }
});


test('spectators use the rear concourse, stay off the field, and pace walks by distance',()=>{
 for(const abbr of Object.keys(TEAM_BALLPARK_GEOMETRY)){
  const layout=parkScene({abbr});
  for(const seat of seats.filter(s=>[0,5,9].includes(s.r)&&[0,4,9].includes(s.c%10))){
   for(const kind of ['exit','food','raffle']){
    const route=layout.path(seat,kind);
    const duration=sceneWalkDuration(route);
    assert.ok(duration>10000,abbr);
    assert.ok(Math.abs(sceneRouteLength(route)/(duration/1000)-spectatorSpeed)<.02);
    const pose=sceneTripAt({route,duration,started:0,hold:3000},duration+1000);
    assert.deepEqual(pose.point,route.at(-1));
    assert.equal(pose.walking,false);
    for(let i=1;i<route.length;i++)for(const progress of [.25,.5,.75,1]){
     const a=route[i-1],b=route[i];
     const point={x:a.x+(b.x-a.x)*progress,y:a.y+(b.y-a.y)*progress};
     assert.equal(pointOnField(point,layout.fieldVertices),false,`${abbr} ${seat.i} ${kind} segment ${i} at ${point.x}, ${point.y}`);
    }
   }
  }
 }
});
