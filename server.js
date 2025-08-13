const express = require('express');
const app = express();
const cors = require("cors");
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));
// MongoDB connection setup
const { MongoClient } = require('mongodb');
const url = 'mongodb://localhost:27017';
const client = new MongoClient(url);

const ffmpeg = require('fluent-ffmpeg');
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');

// Set the path for ffmpeg (used for converting/transcoding)
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

// Set the path for ffprobe (used for metadata like duration)
ffmpeg.setFfprobePath('C:/Program Files/ffmpeg-7.1.1-essentials_build/bin/ffprobe.exe');



app.use(cors())
// Connect to the MongoDB server
async function connect() {
    try {
        await client.connect();
        console.log('Connected to MongoDB server');
    } catch (err) {
        console.error('Error connecting to MongoDB server', err);
        process.exit(1);
    }
}

app.get('/authenticate', async function (req, res){
    try {
        console.log("Received request with uname:", req.query.uname, "and pwd:", req.query.pwd);
		res.setHeader('content-type','application/json')
		res.setHeader("Access-Control-Allow-Origin","*");
        const db = client.db('snu');
        const collection=db.collection('login');        
        const result = await collection.find({uname:req.query.uname,pwd:req.query.pwd}).toArray();
		if(result.length==1)
			data={ status:true,message: "valid user",noOfDocs:result.length,list:result };
        else
			data={ status:false,message: "invalid user",noOfDocs:result.length,list:result };
		res.json(data);
    } catch (err) {
        console.error('Error', err);
        data={ status:false,message: "Failed find the docs"};
		res.json(data);
    }
});

app.get('/register', async function (req, res){
    try {
        console.log("FOR REGISTER: uname:", req.query.username, "and pwd:", req.query.password);
		res.setHeader('content-type','application/json')
		res.setHeader("Access-Control-Allow-Origin","*");
        const db = client.db('snu');
        const collection=db.collection('users'); 
        const collection2=db.collection('login');          
        const result = await collection.insertOne({email:req.query.email,username:req.query.username,password:req.query.password,confirmpwd:req.query.confirmpassword,dob:req.query.dob,gender:req.query.gender});
        await collection2.insertOne({role:'user',uname:req.query.username,pwd:req.query.password});
        if(result.acknowledged)
			data={ status:true,message: "Registered",noOfDocs:result.length,list:result };
        else
			data={ status:false,message: "Not Registered",noOfDocs:result.length,list:result };
		res.json(data);
    } catch (err) {
        console.error('Error', err);
        data={ status:false,message: "Failed find the docs"};
		res.json(data);
    }
});

//user-details for profile
app.get('/getUserDetails', async function (req, res) {
  try {
    res.setHeader('content-type', 'application/json');
    res.setHeader("Access-Control-Allow-Origin", "*");

    const db = client.db('snu');
    const collection = db.collection('users');

    const result = await collection.findOne({ username: req.query.username });

    if (result) {
      data = {
        status: true,
        message: "User found",
        user: result
      };
    } else {
      data = {
        status: false,
        message: "User not found"
      };
    }

    res.json(data);
  } catch (err) {
    console.error('Error', err);
    data = { status: false, message: "Failed to find the user" };
    res.json(data);
  }
});

//Update profile
app.get('/updateUserDetails', async function (req, res) {
  try {
    res.setHeader('content-type','application/json');
    res.setHeader("Access-Control-Allow-Origin","*");

    const db = client.db('snu');
    const collection = db.collection('users');
    const loginCollection=db.collection('login');
    const username = req.query.username;
    const updatedData = {
      email: req.query.email,
      password: req.query.password,
      dob: req.query.dob,
      gender: req.query.gender
    };

    const result = await collection.updateOne(
      { username: username },
      { $set: updatedData }
    );

    await loginCollection.updateOne(
      { uname: username },
      { $set: {pwd: req.query.password,} }
    );

    if (result.modifiedCount > 0) {
      res.json({ status: true, message: "Profile updated successfully" });
    } else {
      res.json({ status: false, message: "Update failed or no changes made" });
    }

  } catch (err) {
    console.error('Error:', err);
    res.json({ status: false, message: "Error updating profile" });
  }
});


app.get('/playlists/top', async (req, res) => {
    try {
        const db = client.db('snu');
        const Playlist = db.collection('playlists');
        const playlists = await Playlist.find({ category: 'top' }).toArray();  

        const serverUrl = "http://localhost:5000"; 
        const updatedPlaylists = playlists.map(playlist => {
            return {
                ...playlist,  
                coverImageUrl: `${serverUrl}${playlist.coverImageUrl}`  
            };
        });

        res.json(updatedPlaylists);  
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

//this
app.get('/playlists/this', async (req, res) => {
  try {
      const db = client.db('snu');
      const Playlist = db.collection('playlists');
      const playlists = await Playlist.find({ category: 'this' }).toArray();  

      const serverUrl = "http://localhost:5000"; 
      const updatedPlaylists = playlists.map(playlist => {
          return {
              ...playlist,  
              coverImageUrl: `${serverUrl}${playlist.coverImageUrl}`  
          };
      });

      res.json(updatedPlaylists);  
  } catch (error) {
      res.status(500).json({ message: error.message });
  }
});
//kollywood
app.get('/playlists/kollywood', async (req, res) => {
  try {
      const db = client.db('snu');
      const Playlist = db.collection('playlists');
      const playlists = await Playlist.find({ category: 'Kollywood' }).toArray();  

      const serverUrl = "http://localhost:5000"; 
      const updatedPlaylists = playlists.map(playlist => {
          return {
              ...playlist,  
              coverImageUrl: `${serverUrl}${playlist.coverImageUrl}`  
          };
      });

      res.json(updatedPlaylists);  
  } catch (error) {
      res.status(500).json({ message: error.message });
  }
});

app.get('/playlists/:id', async (req, res) => {
    const playlistId = req.params.id;
    try {
        const db = client.db('snu');
        const Playlist = db.collection('playlists');
        const Song = db.collection('songs');  // Collection for songs

        const playlist = await Playlist.findOne({ _id: playlistId });

        if (playlist) {
            // Add server URL to coverImageUrl
            const serverUrl = "http://localhost:5000";  // Replace with your actual server URL
            playlist.coverImageUrl = `${serverUrl}${playlist.coverImageUrl}`;

            // Fetch song details using songIds from the playlist
            const songDetails = await Song.find({ _id: { $in: playlist.songIds } }).toArray();

            // Map the song details and add the server URL for fileUrl and coverImageUrl
            playlist.songs = songDetails.map(song => ({
                ...song,
                fileUrl: `${serverUrl}${song.fileUrl}`,
                coverImageUrl: `${serverUrl}${song.coverImageUrl}`
            }));

            res.json(playlist);
        } else {
            res.status(404).json({ message: 'Playlist not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

//User - playlists
app.get('/userplaylists/:id', async (req, res) => {
  const playlistId = req.params.id;
  console.log('Fetching playlist with ID:', playlistId);

  try {
    const db = client.db('snu');
    const UserPlaylist = db.collection('userplaylists');
    const Song = db.collection('songs');
    
    const playlist = await UserPlaylist.findOne({ _id: playlistId });

    if (!playlist) {
      return res.status(404).json({ message: 'Playlist not found' });
    }

    const serverUrl = 'http://localhost:5000';

    playlist.coverImageUrl = `${serverUrl}/${playlist.coverImageUrl}`;
    
    const songDetails = await Song.find({ _id: { $in: playlist.songIds } }).toArray();
    playlist.songs = songDetails.map(song => ({
      ...song,
      fileUrl: `${serverUrl}${song.fileUrl}`,
      coverImageUrl: `${serverUrl}${song.coverImageUrl}`
    }));

    res.json(playlist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


app.get('/getAllsongs', async (req, res) => {
    try {
        const db = client.db('snu');
        const Songs = db.collection('songs');
        const songslist = await Songs.find().toArray(); 
        const serverUrl = "http://localhost:5000"; 
        const updatedSongslist = songslist.map(playlist => {
            return {
                ...playlist,  
                coverImageUrl: `${serverUrl}${playlist.coverImageUrl}`  
            };
        }); 
        res.json(updatedSongslist);  
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

app.get('/userplaylists/user/:username', async (req, res) => {
    const username = req.params.username;
    try {
      const db = client.db('snu');
      const UserPlaylist = db.collection('userplaylists');
  
      const playlists = await UserPlaylist.find({ createdBy: username }).toArray();
  
      const serverUrl = 'http://localhost:5000'; // Adjust based on your setup
      const updatedPlaylists = playlists.map(pl => ({
        ...pl,
        coverImageUrl: `${serverUrl}/${pl.coverImageUrl}`
      }));
  
      res.json(updatedPlaylists);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  });

  const multer = require('multer');
  const path = require('path');
  
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      if (file.fieldname === 'song') {
        cb(null, 'uploads/songs');
      } else if (file.fieldname === 'coverImage') {
        cb(null, 'uploads/songImages');
      } else {
        cb(null, 'uploads/userPlaylistImages');
      }
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      const filename = `${file.fieldname}_${Date.now()}${ext}`;
      cb(null, filename);
    }
  });
  const upload = multer({ storage });
  
  app.post('/create-user-playlist', upload.single('coverImage'), async (req, res) => {
    try {
      const db = client.db('snu');
      const UserPlaylist = db.collection('userplaylists');
  
      const fileUrl = req.file
  ? `uploads/userPlaylistImages/${req.file.filename}` 
  : req.body.coverImageUrl?.replace(/^\/+/, '') || 'uploads/userPlaylistImages/defaultCover.jpg';

      const newPlaylist = {
        _id: 'userplaylist' + Date.now(),
        title: req.body.title,
        description: req.body.description,
        coverImageUrl: fileUrl,
        songIds: JSON.parse(req.body.songIds),
        createdBy: req.body.createdBy
      };
  
      await UserPlaylist.insertOne(newPlaylist);
      res.json({ message: 'Playlist created successfully' });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/admin-upload-song', upload.fields([
    { name: 'song', maxCount: 1 },
    { name: 'coverImage', maxCount: 1 }
  ]), async (req, res) => {
    try {
      if (!req.files || !req.files['song'] || !req.files['coverImage']) {
        return res.status(400).json({ message: 'Missing song or cover image file' });
      }
  
      const songFile = req.files['song'][0];
      const coverFile = req.files['coverImage'][0];
  
      const db = client.db('snu');
      const Songs = db.collection('songs');
  
      const songPath = path.join(__dirname, 'uploads', 'songs', songFile.filename);
  
      ffmpeg.ffprobe(songPath, async (err, metadata) => {
        if (err) {
          console.error('Error getting song duration:', err);
          return res.status(500).json({ message: 'Failed to calculate song duration' });
        }
  
        const durationInSeconds = metadata.format.duration;
  
        const newSong = {
          _id: 'song' + Date.now(),
          title: req.body.title,
          artist: req.body.artist,
          album: req.body.album || '',
          duration: durationInSeconds,
          fileUrl: `/uploads/songs/${songFile.filename}`,
          coverImageUrl: `/uploads/songImages/${coverFile.filename}`
        };
  
        await Songs.insertOne(newSong);
        res.json({ message: '✅ Song uploaded successfully' });
      });
  
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Server error: ' + err.message });
    }
  });
  
  const playlistStorage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, 'uploads/playlistImages'); // 🖼️ For admin playlists
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      const filename = `${file.fieldname}_${Date.now()}${ext}`;
      cb(null, filename);
    }
  });
  const playlistUpload = multer({ storage: playlistStorage });
  
  app.post('/admin-create-playlist', playlistUpload.single('coverImage'), async (req, res) => {
    try {
      const db = client.db('snu');
      const Playlists = db.collection('playlists');
  
      const fileUrl = req.file
        ? `/uploads/playlistImages/${req.file.filename}`
        : req.body.coverImageUrl?.replace(/^\/+/, '') || '/uploads/playlistImages/defaultCover.jpg';
  
      const newPlaylist = {
        _id: 'playlist' + Date.now(),
        title: req.body.title,
        description: req.body.description,
        category: req.body.category,
        coverImageUrl: fileUrl,
        songIds: JSON.parse(req.body.songIds)
      };
  
      await Playlists.insertOne(newPlaylist);
      res.json({ message: 'Admin playlist created successfully' });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

//admin work starts
app.use(express.json()); // make sure this is enabled

app.post('/admin-update-playlist', async (req, res) => {
  try {
    const db = client.db('snu');
    const Playlists = db.collection('playlists');

    const { _id, songIds } = req.body;

    const result = await Playlists.updateOne(
      { _id },
      { $set: { songIds } }
    );

    if (result.modifiedCount > 0) {
      res.json({ message: 'Playlist updated successfully' });
    } else {
      res.status(404).json({ message: 'Playlist not found or no changes made' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});
//--
app.post('/user-update-playlist', async (req, res) => {
  try {
    const db = client.db('snu');
    const Playlists = db.collection('userplaylists');

    const { _id, songIds } = req.body;

    const result = await Playlists.updateOne(
      { _id },
      { $set: { songIds } }
    );

    if (result.modifiedCount > 0) {
      res.json({ message: 'User  playlist updated successfully' });
    } else {
      res.status(404).json({ message: 'User  playlist not found or no changes made' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

//--
app.get('/all-playlists', async (req, res) => {
  try {
    const db = client.db('snu');
    const playlists = await db.collection('playlists').find({}).toArray();
    res.json(playlists);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/user-playlists', async (req, res) => {
  try {
    uname=req.query.uname;
    const db = client.db('snu');
    const playlists = await db.collection('userplaylists').find({createdBy:uname}).toArray();
    res.json(playlists);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
 

//admin work ends
// Start the server 
app.listen(5000, function(){
    console.log('Server running at http://localhost:5000');
    connect(); // Connect to MongoDB when the server starts
});