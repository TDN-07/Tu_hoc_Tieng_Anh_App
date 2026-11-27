/* Dữ liệu khởi đầu: bộ từ vựng + bài đọc. Bạn có thể thêm bộ/bài mới theo đúng định dạng bên dưới. */
window.DATA = {
PACKS: [
{ id: 'ie-env', src: 'IELTS', title: 'IELTS – Environment', desc: 'Từ vựng chủ đề môi trường', words: [
 ['pollution','ô nhiễm'],['climate change','biến đổi khí hậu'],['greenhouse gas','khí nhà kính'],['renewable energy','năng lượng tái tạo'],['deforestation','nạn phá rừng'],['endangered species','loài nguy cấp'],['sustainable','bền vững'],['fossil fuel','nhiên liệu hóa thạch'],['conservation','sự bảo tồn'],['waste management','quản lý rác thải']] },
{ id: 'ie-edu', src: 'IELTS', title: 'IELTS – Education', desc: 'Từ vựng chủ đề giáo dục', words: [
 ['curriculum','chương trình học'],['tuition fee','học phí'],['scholarship','học bổng'],['vocational training','đào tạo nghề'],['literacy','khả năng đọc viết'],['compulsory','bắt buộc'],['extracurricular','ngoại khóa'],['undergraduate','sinh viên đại học'],['academic performance','kết quả học tập'],['distance learning','học từ xa']] },
{ id: 'ie-tech', src: 'IELTS', title: 'IELTS – Technology', desc: 'Từ vựng chủ đề công nghệ', words: [
 ['artificial intelligence','trí tuệ nhân tạo'],['innovation','sự đổi mới'],['automation','tự động hóa'],['cybersecurity','an ninh mạng'],['digital divide','khoảng cách số'],['breakthrough','bước đột phá'],['obsolete','lỗi thời'],['software','phần mềm'],['social media','mạng xã hội'],['surveillance','sự giám sát']] },
{ id: 'ie-health', src: 'IELTS', title: 'IELTS – Health', desc: 'Từ vựng chủ đề sức khỏe', words: [
 ['nutrition','dinh dưỡng'],['obesity','béo phì'],['sedentary lifestyle','lối sống ít vận động'],['chronic disease','bệnh mãn tính'],['immune system','hệ miễn dịch'],['mental health','sức khỏe tinh thần'],['life expectancy','tuổi thọ'],['vaccination','tiêm chủng'],['balanced diet','chế độ ăn cân bằng'],['epidemic','dịch bệnh']] },
{ id: 'th-1', src: 'THPT', title: 'THPT – Từ vựng thường gặp', desc: 'Từ hay xuất hiện trong bài thi', words: [
 ['achieve','đạt được'],['benefit','lợi ích'],['consequence','hậu quả'],['contribute','đóng góp'],['development','sự phát triển'],['disadvantage','bất lợi'],['encourage','khuyến khích'],['generation','thế hệ'],['influence','ảnh hưởng'],['opportunity','cơ hội'],['responsible','chịu trách nhiệm'],['tradition','truyền thống']] },
{ id: 'th-pv', src: 'THPT', title: 'THPT – Cụm động từ thường gặp', desc: 'Phrasal verbs hay gặp', words: [
 ['look after','chăm sóc'],['give up','từ bỏ'],['carry out','thực hiện'],['take part in','tham gia'],['put off','trì hoãn'],['turn down','từ chối'],['set up','thành lập'],['come across','tình cờ gặp'],['get along with','hòa hợp với'],['run out of','cạn kiệt'],['look forward to','mong đợi'],['break down','hỏng']] },
{ id: 'nat-1', src: 'Tự nhiên', title: 'Thiên nhiên & thời tiết', desc: 'Từ vựng khoa học đời sống', words: [
 ['evaporation','sự bay hơi'],['condensation','sự ngưng tụ'],['precipitation','lượng mưa'],['atmosphere','khí quyển'],['erosion','sự xói mòn'],['tectonic plate','mảng kiến tạo'],['gravity','trọng lực'],['current','dòng chảy'],['habitat','môi trường sống'],['ecosystem','hệ sinh thái']] }
],
ARTICLES: [
{ title: 'Why does it rain?', vi: 'Tại sao trời mưa?', level: 'B1', text: [
 'The sun heats the water in oceans, rivers and lakes. Some of the water turns into vapor and rises into the air. This process is called evaporation.',
 'High in the sky, the air is cold. The vapor cools down and becomes tiny drops of water. This is condensation. Millions of drops form a cloud. When the drops become too heavy, they fall to the ground as rain.'],
 kw: [['evaporation','sự bay hơi'],['vapor','hơi nước'],['condensation','sự ngưng tụ'],['cloud','đám mây'],['heavy','nặng'],['ocean','đại dương']] },
{ title: 'Why can fish swim?', vi: 'Tại sao cá biết bơi?', level: 'B1', text: [
 'Fish have a streamlined body, so water moves smoothly around them. Strong muscles on both sides of the body push the tail from side to side. This movement pushes the fish forward.',
 'Fins help fish turn, stop and keep their balance. Many fish also have a swim bladder, a small bag of gas inside the body. It lets them float at the right depth without using much energy.'],
 kw: [['streamlined','thuôn dài, giảm lực cản'],['muscle','cơ bắp'],['fin','vây cá'],['balance','sự thăng bằng'],['swim bladder','bóng bơi'],['depth','độ sâu']] },
{ title: 'Why are there mountains?', vi: 'Tại sao có núi?', level: 'B1', text: [
 'The surface of the Earth is made of huge pieces of rock called tectonic plates. They move very slowly, only a few centimeters each year.',
 'When two plates push against each other, the land is forced upward and folds. Over millions of years, this creates mountains. Some mountains also form when volcanoes erupt and the lava cools into rock.'],
 kw: [['tectonic plate','mảng kiến tạo'],['surface','bề mặt'],['fold','uốn nếp'],['volcano','núi lửa'],['erupt','phun trào'],['lava','dung nham']] }
]
};
