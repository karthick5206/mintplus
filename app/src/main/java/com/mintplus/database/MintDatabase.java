package com.mintplus.database;

import android.content.Context;

import androidx.room.Database;
import androidx.room.Room;
import androidx.room.RoomDatabase;

import com.mintplus.data.network.response.ProductsList;
import com.mintplus.database.dao.CartDao;

@Database(entities = ProductsList.class, exportSchema = false, version = 10)
public abstract class MintDatabase extends RoomDatabase {


    private static final String DATABASENAME = "cart_products";
    private static MintDatabase mInstances;

    public static synchronized MintDatabase getInstance(Context aContext) {
        if (mInstances == null) {
            mInstances = Room.databaseBuilder(aContext.getApplicationContext(), MintDatabase.class, DATABASENAME)
                    .fallbackToDestructiveMigration()
                    .allowMainThreadQueries()
                    .build();
        }
        return mInstances;
    }

    public abstract CartDao mCartDao();
}
