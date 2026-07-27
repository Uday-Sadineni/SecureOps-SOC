#!/bin/bash

# run this as sudo if you are in linux which makes life easier
# this is the ultimate script to run the whole system
clear
echo "trying to start redis db if installed in system"
bash ./startRedisDB.sh
echo "Redis started!!"
cd ..
cd ..
echo "Directory changed for building react"
cd frontend
echo "building react started"
bash -c "npm run build"
echo "building frontend successfully ended"
cd ..
echo "Directory changed for starting server"
echo "------------------------------- IMP ------------------------------------"
echo " If you have not added any user admin to DB,"
echo "Please ADD an user to DB to access DASHBOARD"
echo " refer /project_folder/backend/scripts/AddUser.js file"
echo "------------------------------------------------------------------------"
cd backend
echo "all logs appear here"
bash -c "node server.js"
