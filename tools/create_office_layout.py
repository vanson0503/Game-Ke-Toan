"""Generate the office wings, furnishings and staff from the floor plan below."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]

# The two wings flank the central hall. Room order remains stable for saved data.
ROOMS = [
    ('reception','Sảnh lễ tân','quests',26,1,'#d8c5a2','#c3ae8b','#a6bbb9'),
    ('accounting','Kế toán tổng hợp','journal',1,21,'#a9c9c4','#95b8b2','#82a8a4'),
    ('invoices','Trung tâm hóa đơn','invoice',26,21,'#d8bdac','#c4a996','#b59786'),
    ('sales','Phòng kinh doanh','invoice',1,11,'#b3c8de','#9fb7cf','#879fb9'),
    ('meeting','Phòng họp','survival',1,1,'#b8b9d5','#a7a8c7','#999cba'),
    ('director','Phòng giám đốc','survival',1,51,'#d2bd91','#bda77d','#aa956e'),
    ('hr','Phòng nhân sự','rest',26,11,'#c5cbb0','#b2bc9e','#9ba787'),
    ('archive','Kho chứng từ','journal',26,31,'#c8bdab','#b5aa98','#a39786'),
    ('warehouse','Kho vật tư','invoice',1,41,'#b5c5be','#a1b3aa','#8b9e97'),
    ('tax','Phòng quyết toán','survival',1,31,'#c0b4d2','#ac9fc0','#988ab0'),
    ('shop','Cửa hàng KPI','shop',26,41,'#d6c49c','#c2b087','#aa986f'),
    ('pantry','Pantry thư giãn','rest',26,51,'#d9b69c','#c8a58c','#bd9d88'),
]
STAFF = [
    ('minh','Minh','Lễ tân','Chào mừng bạn! Bảng nhiệm vụ ở quầy lễ tân.',8.5,2.2,False),
    ('linh','Linh','Kế toán viên','Hãy đối chiếu tài khoản Nợ và Có của nghiệp vụ.',10.2,4.5,True),
    ('ha','Hà','Chuyên viên hóa đơn','Máy quét sẵn sàng kiểm tra hóa đơn.',10.3,4.2,True),
    ('son','Sơn','Quản lý kinh doanh','Khách hàng đang đợi phản hồi về chứng từ.',9.4,4.6,False),
    ('an','An','Trưởng nhóm','Cả nhóm đang chuẩn bị cho cuộc họp.',12.1,4.7,True),
    ('nam','Nam','Giám đốc','Mỗi quyết định đều ảnh hưởng đến công ty.',7.9,4.8,False),
    ('mai','Mai','Chuyên viên nhân sự','Nghỉ một chút sẽ giúp bạn hồi năng lượng.',12.6,4.5,True),
    ('bao','Bảo','Kế toán kho','Hồ sơ được phân loại theo từng nghiệp vụ.',9.1,4.7,False),
    ('duc','Đức','Thủ kho','Đối chiếu số lượng và thành tiền trước khi duyệt.',10.5,4.6,False),
    ('lan','Lan','Phụ trách thuế','Mùa quyết toán cần sự cẩn thận.',7.6,4.7,False),
    ('vy','Vy','Quản lý KPI','Xu KPI có thể đổi lấy trang bị hỗ trợ.',8.2,2.1,False),
    ('nhi','Nhi','Nhân viên văn phòng','Cà phê ở đây luôn sẵn sàng.',9.1,4.9,False),
]
WORK_SEATS = {
    'reception':'reception-6','accounting':'accounting-9','invoices':'invoices-7',
    'sales':'sales-7','meeting':'meeting-11','director':'director-5',
    'hr':'hr-5','archive':'archive-7','warehouse':'warehouse-6',
    'tax':'tax-5','shop':'shop-5'
}
# Standing points sit beside each assigned chair, so interactions and walking
# still use clear floor while the visible actor mounts the seat during work.
STAFF_HOME = {
    'reception':(8.5,1.7),'accounting':(10.2,4.3),'invoices':(10.5,4.2),
    'sales':(2.7,4.25),'meeting':(10,6),'director':(11.1,5.8),
    'hr':(12.6,4.3),'archive':(13.5,2.1),'warehouse':(12.1,3.9),
    'tax':(7.6,6.35),'shop':(7.8,5.35)
}
EXTRA_STAFF = [
    ('accounting','thao','Thảo','Kế toán viên','ha',3.7,25.2,'accounting-7','typing'),
    ('accounting','khoa','Khoa','Kế toán viên','son',7.4,25.2,'accounting-8','typing'),
    ('invoices','quynh','Quỳnh','Chuyên viên hóa đơn','linh',32.5,25.2,'invoices-6','typing'),
    ('meeting','hung','Hùng','Chuyên viên kiểm soát','duc',7,7,'meeting-7','sit_office'),
    ('hr','tram','Trâm','Chuyên viên nhân sự','lan',35.9,15.2,'hr-7','typing'),
    ('tax','phuc','Phúc','Chuyên viên thuế','minh',13.4,36.1,'tax-7','typing'),
    ('shop','my','My','Nhân viên cửa hàng','nhi',35.3,46.2,'shop-6','typing'),
]
# Asset, relative x/y, footprint width/depth, interaction enabled.
LAYOUTS = {
    'reception': [('counter',5.7,3.5,5.4,1.1,True),('sofa',1.2,2.2,2.5,1.2,False),
                  ('roundtable',2.1,4.4,1.6,1.3,False),('kiosk',12.7,1.5,1.3,1,True),
                  ('plant',1,5.6,1,1,False),('plant',15,4.9,1,1,False),
                  ('chair',8,2.1,1,1,False),('chair',4.1,4.5,1,1,False),
                  ('chair',1.1,4.1,1,1,False)],
    'accounting': [('desk',1.5,1.4,2.4,1.2,True),('desk',5.2,1.4,2.4,1.2,True),
                   ('desk',9,1.4,2.4,1.2,True),('desk',12.8,1.4,2.4,1.2,True),
                   ('printer',1.2,4.5,1.8,1,False),('cabinet',13.5,4.5,2,1,False),('plant',4,5.5,1,1,False),
                   *[('chair',x,2.7,1,1,False) for x in (2.2,5.9,9.7,13.5)]],
    'invoices': [('scanner',1.3,1.4,2.1,1.2,True),('desk',5.3,1.4,2.4,1.2,True),
                 ('desk',9.3,1.4,2.4,1.2,True),('printer',13.1,1.4,2,1.2,True),
                 ('cabinet',1.3,4.6,2,1,False),('shelf',13.3,4.6,2,1,False),
                 ('chair',6,2.7,1,1,False),('chair',10,2.7,1,1,False)],
    'sales': [('desk',1.4,1.4,2.5,1.2,True),('roundtable',6.2,2,2.4,1.8,True),
              ('board',12.5,1.2,2.5,1,True),('chair',5.1,2.4,1,1,False),
              ('chair',8.8,2.4,1,1,False),('plant',1.1,5.4,1,1,False),('cabinet',13.2,4.7,2,1,False),
              ('chair',2.2,2.8,1,1,False)],
    'meeting': [('conference',5,1.9,6,2.5,True),('chair',4,2.6,1,1,False),('chair',11.2,2.6,1,1,False),
                ('board',1.1,1.2,2.5,1,True),('cabinet',13.5,1.3,2,1,False),('plant',1.2,5.5,1,1,False),
                *[('chair',x,y,1,1,False) for x in (5.5,7.5,9.5) for y in (.8,4.6)]],
    'director': [('executive',8.2,1.7,3.8,1.5,True),('sofa',1.2,.9,2.8,1.2,False),
                 ('roundtable',1.7,2.5,2,1.3,False),('cabinet',13.4,5.5,2.4,1,False),
                 ('plant',15.1,3,1,1,False),('chair',9.5,.4,1,1,False),
                 ('chair',8.5,3.8,1,1,False),('chair',11.6,3.8,1,1,False),
                 ('chair',4.9,1.2,1,1,False),('shelf',1.1,5.6,1.8,.8,False),
                 ('shelf',3.2,5.6,1.8,.8,False),('plant',6.3,.4,.8,.8,False),
                 ('plant',14.2,1.7,.9,.9,False)],
    'hr': [('sofa',1.3,2,2.8,1.2,True),('roundtable',6,2,2.4,1.7,True),('desk',11.5,1.4,2.6,1.2,True),
           ('cabinet',1.3,5,2,1,False),('plant',15.1,5.2,1,1,False),('chair',12.1,2.7,1,1,False),
           ('desk',8.8,1.4,2.4,1.2,True),('chair',9.4,2.7,1,1,False)],
    'archive': [('shelf',1.3,1.3,2.1,1,True),('shelf',4.3,1.3,2.1,1,True),('shelf',7.3,1.3,2.1,1,True),
                ('shelf',10.3,1.3,2.1,1,True),('shelf',13.3,1.3,2.1,1,True),('crate',1.4,4.9,2,1,False),
                ('desk',13.5,2.5,2.4,1.2,True),('chair',14.2,3.8,1,1,False)],
    'warehouse': [('pallet',1.3,1.3,2.7,1.6,True),('pallet',5.3,1.3,2.7,1.6,True),
                   ('crate',9.3,1.3,2,1.2,True),('shelf',13.3,1.3,2.2,1,False),('crate',1.4,4.7,2,1.2,False),
                   ('desk',11.8,3.8,2.4,1.2,True),('chair',12.5,2.6,1,1,False)],
    'tax': [('board',1.4,1.2,2.6,1,True),('executive',5.8,2,3.6,1.5,True),
             ('cabinet',12.8,1.3,2.1,1,False),('printer',1.4,4.8,2,1,False),('plant',15.1,5.2,1,1,False),
             ('chair',7.1,1,1,1,False),('desk',11.2,3.4,2.4,1.2,True),('chair',11.9,2.3,1,1,False)],
    'shop': [('display',1.3,3.4,2.5,1.2,True),('counter',5.5,3.4,4.5,1.2,True),
              ('display',11.8,3.4,2.5,1.2,True),('crate',1.4,1.2,2,1,False),('plant',15.2,1.3,1,1,False),
              ('chair',7.3,2.2,1,1,False),('chair',8.8,2.2,1,1,False)],
    'pantry': [('fridge',1.3,1.3,1.4,1.2,True),('coffee',3.4,1.3,2.2,1.2,True),
                ('game_table',10.5,2,2.5,1.8,True),('sofa',5.8,3.8,2.8,1.2,False),
                ('chair',9.4,2.4,1,1,False),('chair',13.4,2.4,1,1,False),('plant',15.2,5.2,1,1,False)],
}


def write(name,data):
    (ROOT/'config'/f'{name}.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')


if __name__=='__main__':
    rooms=[];furniture=[];characters=[]
    for (rid,name,activity,x,y,floor,line,wall),staff in zip(ROOMS,STAFF):
        north=y>=31
        rooms.append(dict(id=rid,name=name,x=x,y=y,w=17,h=7,activity=activity,
                          door=dict(side='north' if north else 'south',offset=7,size=3),floor=floor,line=line,wall=wall))
        for n,(asset,dx,dy,w,h,interactive) in enumerate(LAYOUTS[rid]):
            item=dict(id=f'{rid}-{n}',asset=asset,x=x+dx,y=y+(7-dy-h if north else dy),w=w,h=h)
            if north or (rid in ('accounting','invoices','sales') and asset=='desk'):item['facing']='north'
            if interactive:item['interaction']='game' if asset=='game_table' else activity
            furniture.append(item)
        cid,cname,role,dialogue,dx,dy,playable=staff
        working_north=rid in ('accounting','invoices','sales','hr','archive')
        home_x,home_y=STAFF_HOME.get(rid,(dx,6.2 if north else dy))
        character=dict(id=cid,name=cname,role=role,asset=cid,x=x+home_x,y=y+home_y,
                       dialogue=dialogue,activity=activity,playable=True,roomId=rid,employee=True,
                       facing='north' if north or working_north else 'south',stationary=rid in ('reception','pantry'))
        if rid in WORK_SEATS:
            character['workSeat']=WORK_SEATS[rid]
            character['workAction']='sit_office' if rid=='meeting' else 'typing'
        characters.append(character)
    for rid,cid,name,role,asset,x,y,seat,action in EXTRA_STAFF:
        activity=next(room['activity'] for room in rooms if room['id']==rid)
        characters.append(dict(id=cid,name=name,role=role,asset=asset,x=x,y=y,
                               dialogue='Mình đang xử lý công việc ở '+next(room['name'] for room in rooms if room['id']==rid)+'.',
                               activity=activity,playable=False,roomId=rid,employee=True,
                               facing='north' if rid in ('accounting','invoices','hr','tax','shop') else 'south',
                               stationary=False,workSeat=seat,workAction=action))
    characters.append(dict(id='visitor',name='Khách chờ',role='Khách đến làm việc',asset='mai',
                           x=30.6,y=6.85,dialogue='Tôi đang chờ đến lượt ở quầy lễ tân.',
                           activity='quests',playable=False,roomId='reception',employee=False,facing='west',stationary=True,
                           workSeat='reception-7',workAction='sit_dining'))
    # Keep the central circulation hall clear. Seating belongs in reception and HR.
    write('world',dict(width=104,height=60,spawn=dict(x=35.5,y=9.5),rooms=rooms,
                       officeZones=[dict(name='Tiếp khách',x=22,y=5),dict(name='Nghiệp vụ kế toán',x=22,y=25),
                                    dict(name='Hậu cần',x=22,y=45),dict(name='Khu nội bộ',x=22,y=55)]))
    write('furniture',furniture)
    write('characters',characters)
    write('room-decor',[
        dict(id='director-lounge-rug',asset='executive_rug',x=2.0,y=53.9,w=5.2,h=3.6),
        dict(id='director-work-rug',asset='executive_rug',x=8.5,y=54.25,w=5.45,h=3.5),
        dict(id='director-wall-art',asset='executive_wall_art',x=1.1,y=53.1,w=.1,h=2.1,yaw=1.57079632679),
    ])
